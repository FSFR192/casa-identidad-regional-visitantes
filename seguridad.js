/* Utilidades de seguridad (sin dependencias): SHA-256 y derivación de claves */
(function (root) {
  'use strict';
  const K = [], H0 = [];
  const frac = x => ((x - Math.floor(x)) * 4294967296) | 0;
  for (let n = 2, c = 0; c < 64; n++) {
    let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; }
    if (p) { if (c < 8) H0.push(frac(Math.sqrt(n))); K.push(frac(Math.cbrt(n))); c++; }
  }
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));

  function sha256(msg) {
    const bytes = Array.from(new TextEncoder().encode(msg)), l = bytes.length * 8;
    bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (l >>> (i * 8)) & 255);
    const h = H0.slice(), w = new Array(64);
    for (let o = 0; o < bytes.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) {
        const a = w[i - 15], b = w[i - 2];
        w[i] = (w[i - 16] + (rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)) + w[i - 7] + (rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10))) | 0;
      }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, hh].forEach((v, i) => h[i] = (h[i] + v) | 0);
    }
    return h.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  /* Clave + sal, con rondas para encarecer los intentos de fuerza bruta */
  function hashPw(pw, salt) { let h = salt + ':' + pw; for (let i = 0; i < 1500; i++) h = sha256(h + salt); return h; }
  function randomString(len, alphabet) {
    const out = []; const buf = new Uint32Array(len); (root.crypto || {}).getRandomValues?.(buf);
    for (let i = 0; i < len; i++) out.push(alphabet[(buf[i] || Math.floor(Math.random() * 4294967296)) % alphabet.length]);
    return out.join('');
  }
  const api = { sha256, hashPw, randomString };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CIRSeg = api;
})(typeof window !== 'undefined' ? window : globalThis);
