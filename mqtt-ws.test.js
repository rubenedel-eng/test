const test = require('node:test');
const assert = require('node:assert/strict');
const MqttWs = require('./mqtt-ws.js');

test('encodes and parses MQTT PUBLISH packet roundtrip including UTF-8', () => {
  const payload = JSON.stringify({ type: 'move', index: 4, player: 'Spieler 1 äöü' });
  const pkt = MqttWs.buildPublishPacket('ttt-rubenedel-v1/ABC123', payload);
  const parsed = MqttWs.parsePackets(pkt);
  assert.equal(parsed.packets.length, 1);
  assert.equal(parsed.packets[0].type, 'PUBLISH');
  assert.equal(parsed.packets[0].topic, 'ttt-rubenedel-v1/ABC123');
  assert.equal(parsed.packets[0].payload, payload);
  assert.equal(parsed.remaining.length, 0);
});

test('two MQTT-WS clients exchange game messages over public broker', async () => {
  const topic = `ttt-rubenedel-test/${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const brokers = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];

  const clientA = MqttWs.createClient(brokers);
  const clientB = MqttWs.createClient(brokers);

  clientA.subscribe(topic);
  clientB.subscribe(topic);

  await new Promise((resolve, reject) => {
    let connected = 0;
    const timer = setTimeout(() => reject(new Error('Broker connect timeout')), 10000);
    const onConn = () => {
      connected++;
      if (connected === 2) {
        clearTimeout(timer);
        resolve();
      }
    };
    clientA.on('connect', onConn);
    clientB.on('connect', onConn);
    clientA.on('error', (err) => { clearTimeout(timer); reject(err); });
    clientB.on('error', (err) => { clearTimeout(timer); reject(err); });
    clientA.connect();
    clientB.connect();
  });

  // Allow brief time for SUBACK on broker before publishing
  await new Promise((r) => setTimeout(r, 400));

  const receivedByB = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Message delivery timeout')), 6000);
    clientB.on('message', (t, msg) => {
      if (t === topic) {
        clearTimeout(timer);
        resolve(JSON.parse(msg));
      }
    });
    clientA.publish(topic, JSON.stringify({ type: 'hello', from: 'A' }));
  });

  assert.equal(receivedByB.type, 'hello');
  assert.equal(receivedByB.from, 'A');

  clientA.close();
  clientB.close();
});
