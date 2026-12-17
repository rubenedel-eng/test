(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MqttWsClient = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function encodeRemainingLength(len) {
    const out = [];
    let x = len;
    do {
      let byte = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) byte |= 128;
      out.push(byte);
    } while (x > 0);
    return out;
  }

  function decodeRemainingLength(bytes, offset) {
    let multiplier = 1;
    let value = 0;
    let pos = offset;
    let encodedByte;
    do {
      if (pos >= bytes.length) return null;
      encodedByte = bytes[pos++];
      value += (encodedByte & 127) * multiplier;
      if (multiplier > 128 * 128 * 128) {
        throw new Error('Malformed MQTT remaining length');
      }
      multiplier *= 128;
    } while ((encodedByte & 128) !== 0);
    return { value, nextOffset: pos };
  }

  function encodeUtf8String(str) {
    const strBytes = encoder.encode(str);
    const out = new Uint8Array(2 + strBytes.length);
    out[0] = (strBytes.length >> 8) & 0xff;
    out[1] = strBytes.length & 0xff;
    out.set(strBytes, 2);
    return out;
  }

  function concatBytes(parts) {
    let total = 0;
    for (const p of parts) total += p.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const p of parts) {
      out.set(p, offset);
      offset += p.length;
    }
    return out;
  }

  function buildPacket(headerByte, payloadBytes) {
    const remLen = encodeRemainingLength(payloadBytes.length);
    return concatBytes([new Uint8Array([headerByte, ...remLen]), payloadBytes]);
  }

  function buildConnectPacket(clientId, keepAliveSec = 30) {
    const protocolName = encodeUtf8String('MQTT');
    const protocolLevel = new Uint8Array([4]); // MQTT 3.1.1
    const connectFlags = new Uint8Array([0x02]); // Clean Session
    const keepAlive = new Uint8Array([(keepAliveSec >> 8) & 0xff, keepAliveSec & 0xff]);
    const clientIdBytes = encodeUtf8String(clientId);
    return buildPacket(
      0x10,
      concatBytes([protocolName, protocolLevel, connectFlags, keepAlive, clientIdBytes])
    );
  }

  function buildSubscribePacket(packetId, topic) {
    const idBytes = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
    const topicBytes = encodeUtf8String(topic);
    const qosByte = new Uint8Array([0x00]); // QoS 0
    return buildPacket(0x82, concatBytes([idBytes, topicBytes, qosByte]));
  }

  function buildPublishPacket(topic, message) {
    const topicBytes = encodeUtf8String(topic);
    const payloadBytes = typeof message === 'string' ? encoder.encode(message) : message;
    return buildPacket(0x30, concatBytes([topicBytes, payloadBytes]));
  }

  function buildPingReqPacket() {
    return new Uint8Array([0xc0, 0x00]);
  }

  function buildDisconnectPacket() {
    return new Uint8Array([0xe0, 0x00]);
  }

  function parsePackets(buffer) {
    const packets = [];
    let offset = 0;
    while (offset < buffer.length) {
      if (offset + 2 > buffer.length) break;
      const header = buffer[offset];
      const rem = decodeRemainingLength(buffer, offset + 1);
      if (!rem) break;
      const end = rem.nextOffset + rem.value;
      if (end > buffer.length) break;

      const packetType = (header >> 4) & 0x0f;
      const flags = header & 0x0f;
      const body = buffer.subarray(rem.nextOffset, end);

      if (packetType === 2) {
        // CONNACK
        packets.push({ type: 'CONNACK', returnCode: body[1] });
      } else if (packetType === 3) {
        // PUBLISH
        const qos = (flags >> 1) & 0x03;
        const topicLen = (body[0] << 8) | body[1];
        const topicStart = 2;
        const topicEnd = topicStart + topicLen;
        const topic = decoder.decode(body.subarray(topicStart, topicEnd));
        let payloadStart = topicEnd;
        let packetId = null;
        if (qos > 0) {
          packetId = (body[payloadStart] << 8) | body[payloadStart + 1];
          payloadStart += 2;
        }
        const payload = decoder.decode(body.subarray(payloadStart));
        packets.push({ type: 'PUBLISH', topic, payload, qos, packetId });
      } else if (packetType === 9) {
        // SUBACK
        const packetId = (body[0] << 8) | body[1];
        packets.push({ type: 'SUBACK', packetId });
      } else if (packetType === 13) {
        // PINGRESP
        packets.push({ type: 'PINGRESP' });
      }

      offset = end;
    }
    return { packets, remaining: buffer.subarray(offset) };
  }

  function createClient(urls, options = {}) {
    const urlList = Array.isArray(urls) ? urls : [urls];
    const WebSocketImpl = options.WebSocket || (typeof WebSocket !== 'undefined' ? WebSocket : null);
    if (!WebSocketImpl) {
      throw new Error('WebSocket is not available');
    }

    const clientId = options.clientId || `ttt_${Math.random().toString(36).slice(2, 10)}`;
    const keepAliveSec = options.keepAliveSec || 25;
    const connectTimeoutMs = options.connectTimeoutMs || 6000;
    const autoReconnect = options.reconnect !== false;

    let ws = null;
    let closedByUser = false;
    let rxBuffer = new Uint8Array(0);
    let pingTimer = null;
    let reconnectTimer = null;
    let packetIdCounter = 1;
    const subscriptions = new Set();
    const handlers = {
      connect: [],
      subscribed: [],
      message: [],
      close: [],
      error: []
    };

    function emit(event, ...args) {
      for (const fn of handlers[event]) {
        try {
          fn(...args);
        } catch (err) {
          // Ignore listener errors
        }
      }
    }

    function clearTimers() {
      if (pingTimer) {
        clearInterval(pingTimer);
        pingTimer = null;
      }
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    }

    function connect(urlIndex = 0) {
      if (closedByUser) return;
      if (urlIndex >= urlList.length) {
        emit('error', new Error('Alle Verbindungsserver sind nicht erreichbar.'));
        return;
      }

      const url = urlList[urlIndex];
      let settled = false;
      let socket;
      try {
        socket = new WebSocketImpl(url, 'mqtt');
        socket.binaryType = 'arraybuffer';
      } catch (err) {
        connect(urlIndex + 1);
        return;
      }

      ws = socket;
      const timeoutTimer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try { socket.close(); } catch {}
          connect(urlIndex + 1);
        }
      }, connectTimeoutMs);

      socket.onopen = () => {
        if (closedByUser) {
          socket.close();
          return;
        }
        rxBuffer = new Uint8Array(0);
        socket.send(buildConnectPacket(clientId, keepAliveSec));
      };

      socket.onmessage = async (evt) => {
        let chunk;
        if (evt.data instanceof ArrayBuffer) {
          chunk = new Uint8Array(evt.data);
        } else if (typeof Blob !== 'undefined' && evt.data instanceof Blob) {
          chunk = new Uint8Array(await evt.data.arrayBuffer());
        } else if (ArrayBuffer.isView(evt.data)) {
          chunk = new Uint8Array(evt.data.buffer, evt.data.byteOffset, evt.data.byteLength);
        } else {
          return;
        }

        rxBuffer = concatBytes([rxBuffer, chunk]);
        const parsed = parsePackets(rxBuffer);
        rxBuffer = parsed.remaining;

        for (const pkt of parsed.packets) {
          if (pkt.type === 'CONNACK') {
            clearTimeout(timeoutTimer);
            if (pkt.returnCode === 0) {
              settled = true;
              for (const topic of subscriptions) {
                socket.send(buildSubscribePacket(packetIdCounter++, topic));
              }
              clearTimers();
              pingTimer = setInterval(() => {
                if (ws && ws.readyState === 1) {
                  ws.send(buildPingReqPacket());
                }
              }, keepAliveSec * 1000);
              emit('connect', url);
            } else {
              settled = true;
              try { socket.close(); } catch {}
              connect(urlIndex + 1);
            }
          } else if (pkt.type === 'SUBACK') {
            emit('subscribed', pkt.packetId);
          } else if (pkt.type === 'PUBLISH') {
            emit('message', pkt.topic, pkt.payload);
          }
        }
      };

      socket.onerror = () => {
        if (!settled) {
          clearTimeout(timeoutTimer);
          settled = true;
          try { socket.close(); } catch {}
          connect(urlIndex + 1);
        }
      };

      socket.onclose = () => {
        clearTimeout(timeoutTimer);
        clearTimers();
        if (settled && !closedByUser) {
          emit('close');
          if (autoReconnect) {
            reconnectTimer = setTimeout(() => connect(0), 1500);
          }
        }
      };
    }

    return {
      clientId,
      on(event, fn) {
        if (handlers[event]) handlers[event].push(fn);
      },
      connect() {
        closedByUser = false;
        connect(0);
      },
      subscribe(topic) {
        subscriptions.add(topic);
        if (ws && ws.readyState === 1) {
          ws.send(buildSubscribePacket(packetIdCounter++, topic));
        }
      },
      publish(topic, payload) {
        if (!ws || ws.readyState !== 1) return false;
        ws.send(buildPublishPacket(topic, payload));
        return true;
      },
      close() {
        closedByUser = true;
        clearTimers();
        if (ws) {
          try {
            if (ws.readyState === 1) ws.send(buildDisconnectPacket());
            ws.close();
          } catch {}
          ws = null;
        }
      }
    };
  }

  return {
    buildConnectPacket,
    buildSubscribePacket,
    buildPublishPacket,
    buildPingReqPacket,
    buildDisconnectPacket,
    parsePackets,
    createClient
  };
});
