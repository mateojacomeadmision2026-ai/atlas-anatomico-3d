# Auditoría de lateralidad: en el sistema de coordenadas del atlas el lado IZQUIERDO del paciente está en +x.
# Recorre todas las piezas con lado declarado (BodyParts3D y Z-Anatomy) y lista las que tienen el centroide en el lado opuesto.
# Uso: python3 tools/audit_laterality.py [--json salida.json]
import os
import json, gzip, struct, re, sys
import numpy as np
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) if len(sys.argv) < 3 or sys.argv[1] != '--root' else sys.argv[2]

def decode_pack(path):
    u8 = gzip.decompress(open(path, 'rb').read())
    hl = struct.unpack_from('<I', u8, 0)[0]; head = json.loads(u8[4:4 + hl]); off = (4 + hl + 3) & ~3; out = {}
    for p in head:
        D = np.frombuffer(u8, dtype=np.uint16, count=p['n'] * 3, offset=off); off = (off + p['n'] * 6 + 3) & ~3
        I = np.frombuffer(u8, dtype=np.uint32 if p['big'] else np.uint16, count=p['ni'], offset=off); off = (off + p['ni'] * (4 if p['big'] else 2) + 3) & ~3
        pos = np.zeros((p['n'], 3))
        for k in range(3):
            v = np.cumsum(D[k * p['n']:(k + 1) * p['n']].astype(np.int64)) & 0xffff
            pos[:, k] = p['mn'][k] + v * (p['mx'][k] - p['mn'][k]) / 65535
        idx = (np.cumsum(I.astype(np.int64)) & (0xffffffff if p['big'] else 0xffff)).reshape(-1, 3)
        out[p['name']] = (pos, idx)
    return out

def load_js_obj(path, name=None):
    s = open(path).read()
    if name: m = re.search(name + r' = (\{.*?\});\n', s, re.S); return json.loads(m.group(1))
    return json.loads(re.sub(r'^.*?export default ', '', s, flags=re.S).rstrip().rstrip(';'))

DN = load_js_obj(A + '/src/data/detail-names.js'); ZN = load_js_obj(A + '/src/data/z-names.js', 'ZN')
# correcciones registradas en src/data/laterality-fixes.js
_fx = open(A + '/src/data/laterality-fixes.js').read()
SWAPS = re.findall(r"\['([\w]+)', '([\w]+)', '", _fx); REVIEW = set(re.findall(r"^\s+(\w+): '", _fx, re.M))
for a_, b_ in SWAPS:
    for T in (DN, ZN):
        if a_ in T and b_ in T: T[a_], T[b_] = T[b_], T[a_]
# «derecho/izquierdo» que nombra una parte de un órgano y no el lado del cuerpo
ORGANPART = re.compile(r'ventricle|atri|coronary|cardiac|marginal|conus|interventricular|hepatic|portal|gastric|lobe|caudate|bronch|heart|cusp|valve|papillary|bile|biliary|gastro-?epiploic|gastro-omental', re.I)
def side_of(en):
    e = en.lower()
    if re.search(r'\bleft\b', e): return 'l'
    if re.search(r'\bright\b', e): return 'r'
    return None
bad = []; checked = 0; degen = {}
for pack, names in [('detail-male', DN), ('z-male', ZN)]:
    P = decode_pack(f'{A}/assets/{pack}-hifi.bin.gz' if os.path.exists(f'{A}/assets/{pack}-hifi.bin.gz') else f'{A}/assets/{pack}.bin.gz')
    for k, (pos, idx) in P.items():
        if k not in names: continue
        # triángulos degenerados (área ~0 o índices repetidos)
        a, b, c = pos[idx[:, 0]], pos[idx[:, 1]], pos[idx[:, 2]]
        ar = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
        nd = int(((ar < 1e-10) | (idx[:, 0] == idx[:, 1]) | (idx[:, 1] == idx[:, 2]) | (idx[:, 0] == idx[:, 2])).sum())
        if nd: degen[k] = nd
        sd = side_of(names[k][1])
        if not sd or ORGANPART.search(names[k][1]) or k in REVIEW: continue
        checked += 1
        cx = float(pos[:, 0].mean()); w = float(pos[:, 0].max() - pos[:, 0].min())
        # estructuras que cruzan la línea media no se pueden juzgar por el centroide
        if abs(cx) < 0.004: continue
        if (sd == 'l' and cx < 0) or (sd == 'r' and cx > 0):
            bad.append({'key': k, 'pack': pack, 'es': names[k][0], 'en': names[k][1], 'side': sd, 'cx': round(cx, 4), 'width': round(w, 4)})
print(f'correcciones aplicadas: {len(SWAPS)} pares; en revisión: {len(REVIEW)}')
print(f'piezas con lado comprobadas: {checked}; con lado invertido: {len(bad)}')
for b in bad: print(f"  {b['pack']:12s} {b['key']:45s} {b['side']} cx={b['cx']:+.4f}  {b['es']}")
print(f'piezas con triángulos degenerados: {len(degen)}; total triángulos degenerados: {sum(degen.values())}')
if '--json' in sys.argv: json.dump({'checked': checked, 'inverted': bad, 'degenerate': degen}, open(sys.argv[sys.argv.index('--json') + 1], 'w'), ensure_ascii=False, indent=1)
