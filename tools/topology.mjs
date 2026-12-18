export function topo(pos, idx) {
  const n = pos.length / 3; const E = new Map(); let L = 0;
  for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = idx[t + k], b = idx[t + (k + 1) % 3]; const key = a < b ? a * n + b : b * n + a; const e = E.get(key) || [0, 0]; e[a < b ? 0 : 1]++; E.set(key, e);
    L += Math.hypot(pos[3 * a] - pos[3 * b], pos[3 * a + 1] - pos[3 * b + 1], pos[3 * a + 2] - pos[3 * b + 2]);
  }
  let open = 0, nonman = 0, flip = 0; for (const [, [f, r]] of E) { const c = f + r; if (c === 1) open++; else if (c > 2) nonman++; else if (f === 2 || r === 2) flip++; }
  return { tris: idx.length / 3, open, nonman, flip, edgeMm: +(L / idx.length * 1000).toFixed(2) };
}
