(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TicTacToeQR = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  // Level M capacity & Reed-Solomon block definitions for Versions 1..10
  // [totalDataCodewords, ecPerBlock, numBlocksGroup1, dataPerBlockGroup1, numBlocksGroup2, dataPerBlockGroup2]
  const VERSION_TABLE_M = {
    1: [16, 10, 1, 16, 0, 0],
    2: [28, 16, 1, 28, 0, 0],
    3: [44, 26, 1, 44, 0, 0],
    4: [64, 18, 2, 32, 0, 0],
    5: [86, 24, 2, 43, 0, 0],
    6: [108, 16, 4, 27, 0, 0],
    7: [124, 18, 4, 31, 0, 0],
    8: [154, 22, 2, 38, 2, 39],
    9: [182, 22, 3, 36, 2, 37],
    10: [216, 26, 4, 43, 1, 44]
  };

  const ALIGNMENT_POSITIONS = {
    1: [],
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50]
  };

  // Precompute GF(256) exp/log tables with primitive polynomial 0x11d
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGf() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEc(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(data.length + ecCount);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  function chooseVersion(byteLength) {
    for (let v = 1; v <= 10; v++) {
      const countBits = v <= 9 ? 8 : 16;
      const totalBits = VERSION_TABLE_M[v][0] * 8;
      const neededBits = 4 + countBits + byteLength * 8;
      if (neededBits <= totalBits) return v;
    }
    throw new Error('Text ist zu lang für einen QR-Code.');
  }

  function encodeDataCodewords(text) {
    const bytes = new TextEncoder().encode(text);
    const version = chooseVersion(bytes.length);
    const [totalDataCodewords] = VERSION_TABLE_M[version];
    const totalBits = totalDataCodewords * 8;

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >> i) & 1);
      }
    };

    // Byte mode indicator (0100)
    pushBits(0b0100, 4);
    // Character count
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    // Payload bytes
    for (const b of bytes) pushBits(b, 8);
    // Terminator (up to 4 zero bits)
    const termLen = Math.min(4, totalBits - bits.length);
    pushBits(0, termLen);
    // Pad to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      codewords.push(byte);
    }

    const padBytes = [0xec, 0x11];
    let padIdx = 0;
    while (codewords.length < totalDataCodewords) {
      codewords.push(padBytes[padIdx % 2]);
      padIdx++;
    }

    return { version, codewords: new Uint8Array(codewords) };
  }

  function interleaveBlocks(version, dataCodewords) {
    const [, ecPerBlock, g1Count, g1Data, g2Count, g2Data] = VERSION_TABLE_M[version];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1Count; i++) {
      const block = dataCodewords.slice(offset, offset + g1Data);
      offset += g1Data;
      dataBlocks.push(block);
      ecBlocks.push(rsComputeEc(block, ecPerBlock));
    }
    for (let i = 0; i < g2Count; i++) {
      const block = dataCodewords.slice(offset, offset + g2Data);
      offset += g2Data;
      dataBlocks.push(block);
      ecBlocks.push(rsComputeEc(block, ecPerBlock));
    }

    const result = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let col = 0; col < maxDataLen; col++) {
      for (const block of dataBlocks) {
        if (col < block.length) result.push(block[col]);
      }
    }
    for (let col = 0; col < ecPerBlock; col++) {
      for (const ec of ecBlocks) {
        result.push(ec[col]);
      }
    }
    return new Uint8Array(result);
  }

  function createMatrix(size) {
    return {
      size,
      modules: Array.from({ length: size }, () => Array(size).fill(false)),
      isFunction: Array.from({ length: size }, () => Array(size).fill(false))
    };
  }

  function setFunc(mat, r, c, dark) {
    mat.modules[r][c] = Boolean(dark);
    mat.isFunction[r][c] = true;
  }

  function drawFinderPattern(mat, top, left) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= mat.size || c < 0 || c >= mat.size) continue;
        const isBorder = dr === -1 || dr === 7 || dc === -1 || dc === 7;
        const isDark =
          !isBorder &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(mat, r, c, isDark);
      }
    }
  }

  function drawAlignmentPattern(mat, centerR, centerC) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dist = Math.max(Math.abs(dr), Math.abs(dc));
        setFunc(mat, centerR + dr, centerC + dc, dist !== 1);
      }
    }
  }

  function drawFunctionPatterns(mat, version) {
    const size = mat.size;
    drawFinderPattern(mat, 0, 0);
    drawFinderPattern(mat, 0, size - 7);
    drawFinderPattern(mat, size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const dark = i % 2 === 0;
      setFunc(mat, 6, i, dark);
      setFunc(mat, i, 6, dark);
    }

    // Alignment patterns (skip only the 3 corners occupied by finder patterns)
    const pos = ALIGNMENT_POSITIONS[version];
    const lastIdx = pos.length - 1;
    for (let ri = 0; ri < pos.length; ri++) {
      for (let ci = 0; ci < pos.length; ci++) {
        if (
          (ri === 0 && ci === 0) ||
          (ri === 0 && ci === lastIdx) ||
          (ri === lastIdx && ci === 0)
        ) {
          continue;
        }
        drawAlignmentPattern(mat, pos[ri], pos[ci]);
      }
    }

    // Dark module
    setFunc(mat, 4 * version + 9, 8, true);

    // Reserve format info areas
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        mat.isFunction[8][i] = true;
        mat.isFunction[i][8] = true;
      }
    }
    for (let i = 0; i < 8; i++) {
      mat.isFunction[8][size - 1 - i] = true;
      mat.isFunction[size - 1 - i][8] = true;
    }

    // Version info for >= 7
    if (version >= 7) {
      let rem = version << 12;
      for (let i = 17; i >= 12; i--) {
        if ((rem >> i) & 1) {
          rem ^= 0x1f25 << (i - 12);
        }
      }
      const bits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const dark = ((bits >> i) & 1) === 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(mat, a, b, dark);
        setFunc(mat, b, a, dark);
      }
    }
  }

  function placeCodewords(mat, codewords) {
    const size = mat.size;
    let bitIndex = 0;
    const totalBits = codewords.length * 8;

    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          const upward = ((right + 1) & 2) === 0;
          const r = upward ? size - 1 - vert : vert;
          if (!mat.isFunction[r][c] && bitIndex < totalBits) {
            const byte = codewords[bitIndex >> 3];
            const bit = (byte >> (7 - (bitIndex & 7))) & 1;
            mat.modules[r][c] = bit === 1;
            bitIndex++;
          }
        }
      }
    }
  }

  function maskCondition(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function applyMask(mat, mask) {
    const size = mat.size;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!mat.isFunction[r][c] && maskCondition(mask, r, c)) {
          mat.modules[r][c] = !mat.modules[r][c];
        }
      }
    }
  }

  function writeFormatInfo(mat, mask) {
    // Error correction Level M = 00
    const data = (0b00 << 3) | mask;
    let rem = data << 10;
    for (let i = 14; i >= 10; i--) {
      if ((rem >> i) & 1) {
        rem ^= 0x537 << (i - 10);
      }
    }
    const bits = ((data << 10) | rem) ^ 0x5412;

    const size = mat.size;
    // Bit 14 (MSB) -> (8,0), ..., bit 0 (LSB) -> (0,8)
    for (let i = 0; i <= 5; i++) setFunc(mat, 8, i, (bits >> (14 - i)) & 1);
    setFunc(mat, 8, 7, (bits >> 8) & 1);
    setFunc(mat, 8, 8, (bits >> 7) & 1);
    setFunc(mat, 7, 8, (bits >> 6) & 1);
    for (let i = 9; i < 15; i++) setFunc(mat, 14 - i, 8, (bits >> (14 - i)) & 1);

    // Bottom-left (bits 14..8) and top-right (bits 7..0)
    for (let i = 0; i < 7; i++) setFunc(mat, size - 1 - i, 8, (bits >> (14 - i)) & 1);
    for (let i = 7; i < 15; i++) setFunc(mat, 8, size - 15 + i, (bits >> (14 - i)) & 1);
  }

  function computePenalty(modules) {
    const size = modules.length;
    let penalty = 0;

    // Rule 1: 5+ consecutive modules in row/col
    for (let r = 0; r < size; r++) {
      let runColor = modules[r][0];
      let runLen = 1;
      for (let c = 1; c < size; c++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }
    for (let c = 0; c < size; c++) {
      let runColor = modules[0][c];
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }

    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          penalty += 3;
        }
      }
    }

    // Rule 4: dark module ratio
    let darkCount = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules[r][c]) darkCount++;
      }
    }
    const percent = (darkCount * 100) / (size * size);
    penalty += Math.floor(Math.abs(percent - 50) / 5) * 10;

    return penalty;
  }

  function generate(text) {
    const { version, codewords } = encodeDataCodewords(text);
    const fullStream = interleaveBlocks(version, codewords);
    const size = version * 4 + 17;

    let bestMask = 0;
    let bestScore = Infinity;
    let bestModules = null;

    for (let mask = 0; mask < 8; mask++) {
      const mat = createMatrix(size);
      drawFunctionPatterns(mat, version);
      placeCodewords(mat, fullStream);
      applyMask(mat, mask);
      writeFormatInfo(mat, mask);

      const score = computePenalty(mat.modules);
      if (score < bestScore) {
        bestScore = score;
        bestMask = mask;
        bestModules = mat.modules;
      }
    }

    return {
      version,
      size,
      mask: bestMask,
      modules: bestModules,
      toSvg(options = {}) {
        const margin = options.margin !== undefined ? options.margin : 4;
        const darkColor = options.darkColor || '#111111';
        const lightColor = options.lightColor || '#ffffff';
        const total = size + margin * 2;
        let paths = '';
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (bestModules[r][c]) {
              paths += `M${c + margin},${r + margin}h1v1h-1z`;
            }
          }
        }
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR-Code zum Beitreten"><rect width="100%" height="100%" fill="${lightColor}"/><path d="${paths}" fill="${darkColor}"/></svg>`;
      }
    };
  }

  return {
    generate
  };
});
