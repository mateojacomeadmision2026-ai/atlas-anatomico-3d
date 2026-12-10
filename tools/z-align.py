# Empareja huesos de Z-Anatomy con los mismos huesos de BodyParts3D (modelo detallado actual)
# y calcula traslaciones por hueso para construir un campo de alineación suave.
import json, re, sys, gzip, struct
import numpy as np
S = '/tmp/claude-0/-home-user/917cfe12-61c9-5eb8-ab3f-c2749934e9bb/scratchpad'
zb = json.load(open(S + '/z/zbbox.json'))
cat = {x['key']: x for x in json.load(open(S + '/allparts.json'))}

def decode_pack(path):
    u8 = gzip.decompress(open(path, 'rb').read())
    hl = struct.unpack_from('<I', u8, 0)[0]; head = json.loads(u8[4:4 + hl]); off = (4 + hl + 3) & ~3; out = {}
    for p in head:
        D = np.frombuffer(u8, dtype=np.uint16, count=p['n'] * 3, offset=off); off = (off + p['n'] * 6 + 3) & ~3
        off = (off + p['ni'] * (4 if p['big'] else 2) + 3) & ~3
        pos = np.zeros((p['n'], 3))
        for k in range(3):
            v = np.cumsum(D[k * p['n']:(k + 1) * p['n']].astype(np.int64)) & 0xffff
            pos[:, k] = p['mn'][k] + v * (p['mx'][k] - p['mn'][k]) / 65535
        out[p['name']] = pos
    return out
bp = decode_pack('/home/user/atlas/assets/detail-male.bin.gz')

ORD = ['first', 'second', 'third', 'fourth', 'fifth']
def norm_bp(label):
    l = label.lower(); side = '_l' if re.search(r'\bleft\b', l) else '_r' if re.search(r'\bright\b', l) else ''
    l = re.sub(r'\b(left|right)\b ', '', l).strip()
    m = re.match(r'(\w+) (cervical|thoracic|lumbar) vertebra', l)
    if m: return 'vertebra_' + {'cervical': 'c', 'thoracic': 't', 'lumbar': 'l'}[m.group(2)] + str(['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'].index(m.group(1)) + 1)
    rep = {'atlas': 'atlas_c1', 'axis': 'axis_c2', 'manubrium': 'manubrium_of_sternum', 'ethmoid': 'ethmoid_bone', 'sphenoid bone': 'sphenoid_bone', 'navicular bone of foot': 'navicular_bone', 'capitate': 'capitate_bone', 'hamate': 'hamate_bone', 'lunate': 'lunate_bone', 'pisiform': 'pisiform_bone', 'scaphoid': 'scaphoid_bone', 'trapezium': 'trapezium_bone', 'trapezoid': 'trapezoid_bone', 'triquetral': 'triquetrum_bone', 'hip bone': 'hip_bone', 'inferior nasal concha': 'inferior_nasal_concha_bone'}
    if l in rep: return rep[l] + side
    m = re.match(r'(distal|middle|proximal) phalanx of (.+)', l)
    if m:
        d = {'thumb': 'first_finger_of_hand', 'index finger': 'second_finger_of_hand', 'middle finger': 'third_finger_of_hand', 'ring finger': 'fourth_finger_of_hand', 'little finger': 'fifth_finger_of_hand', 'big toe': 'first_finger_of_foot', 'second toe': 'second_finger_of_foot', 'third toe': 'third_finger_of_foot', 'fourth toe': 'fourth_finger_of_foot', 'little toe': 'fifth_finger_of_foot'}[m.group(2)]
        return f'{m.group(1)}_phalanx_of_{d}{side}'
    return l.replace(' ', '_') + side

pairs = []
for k, it in cat.items():
    if it['kind'] != 'bone' or k not in bp: continue
    z = 'skeletal.' + norm_bp(it['label'])
    if z not in zb: continue
    zc = (np.array(zb[z][0]) + np.array(zb[z][1])) / 2; zs = np.array(zb[z][1]) - np.array(zb[z][0])
    p = bp[k]; bc = (p.min(0) + p.max(0)) / 2; bs = p.max(0) - p.min(0)
    pairs.append((z, zc, bc - zc, bs / np.maximum(zs, 1e-3)))
print('pares', len(pairs), file=sys.stderr)
for z, zc, d, sc in pairs[::12]: print(f'{z:45s} centro {np.round(zc,3)} desplaz {np.round(d,3)} escala {np.round(sc,2)}', file=sys.stderr)
D = np.array([p[2] for p in pairs]); print('desplazamiento medio', np.round(D.mean(0), 4), 'desv', np.round(D.std(0), 4), file=sys.stderr)
json.dump([{'z': z, 'c': zc.tolist(), 'd': d.tolist()} for z, zc, d, sc in pairs], open(S + '/z/anchors.json', 'w'))
