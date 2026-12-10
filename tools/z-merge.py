# Fusiona las estructuras de Z-Anatomy con el modelo detallado actual (BodyParts3D):
#  1) alinea cada vértice con un campo IDW construido con 201 huesos ancla,
#  2) descarta las estructuras que ya existen (cobertura superficial bidireccional),
#  3) asigna sistema, tipo, grupo base (o grupo virtual) y nombres es/la/en,
#  4) escribe un volcado alineado (para empaquetar) y src/data/z-names.js.
import json, gzip, struct, re, sys, collections
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, '/home/user/atlas/tools')
from la_es import translate, N, MISSING, known
from en_es import EN_ES

S = '/tmp/claude-0/-home-user/917cfe12-61c9-5eb8-ab3f-c2749934e9bb/scratchpad'
R = S + '/dl/svitylo/package/releases/1.2.0'
A = '/home/user/atlas'
man = json.load(open(R + '/manifest.json')); ST = {s['id']: s for s in man['structures']}
LA = json.load(open(R + '/names/la.json'))['entries']; EN = json.load(open(R + '/names/en.json'))['entries']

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

# ---------------------------------------------------------------- datos
zh = json.load(open(S + '/z/zdump.json')); zb = np.fromfile(S + '/z/zdump.bin', dtype=np.uint8)
Z = {}; off = 0
for h in zh:
    P = np.frombuffer(zb, dtype=np.float32, count=h['n'] * 3, offset=off).reshape(-1, 3).astype(np.float64); off += h['n'] * 12
    I = np.frombuffer(zb, dtype=np.uint32, count=h['ni'], offset=off).copy(); off += h['ni'] * 4
    Z[h['id']] = [P, I]
anc = json.load(open(S + '/z/anchors.json')); AC = np.array([a['c'] for a in anc]); AD = np.array([a['d'] for a in anc]); AT = cKDTree(AC)
def align(P):
    d, i = AT.query(P, k=8); w = 1 / (d ** 2 + 0.02 ** 2)
    return P + (w[..., None] * AD[i]).sum(1) / w.sum(1)[:, None]
for k in Z: Z[k][0] = align(Z[k][0])

DN = json.loads(re.sub(r'^.*?export default ', '', open(A + '/src/data/detail-names.js').read(), flags=re.S).rstrip().rstrip(';'))
BP = decode_pack(A + '/assets/detail-male.bin.gz')
CO = decode_pack(A + '/assets/male-full.bin.gz')

# ---------------------------------------------------------------- clasificación
def chain(i):
    c = []
    while i: c.append(i); i = ST[i].get('parent') if i in ST else None
    return c[::-1]
def en_of(i): return (EN.get(i) or {}).get('name') or ''
def la_of(i): return (LA.get(i) or {}).get('name') or ''
SOFT = re.compile(r'fascia|aponeuros|bursa|sheath|retinacul|ligament|tendon|linea alba|septum|tract|galea|band|raphe|chiasm|arch\b|sling', re.I)
def zkind(i):
    s = ST[i]; sysz = s['system']; c = chain(i); ce = ' / '.join(en_of(x) for x in c); e = en_of(i)
    if sysz == 'skeletal':
        if 'Teeth' in ce: return 'tooth'
        if re.search(r'cartilage', e, re.I): return 'cartilage'
        return 'bone'
    if sysz == 'muscular':
        if re.search(r'bursa|sheath', e, re.I): return 'bursa'
        if re.search(r'fascia|aponeuros|retinacul|septum|linea alba|tract|galea', e, re.I): return 'fascia'
        if re.search(r'ligament|tendon|tendinous|tarsus|trochlea|arch|raphe|band|sling', e, re.I) and not re.search(r'muscles?$', e, re.I): return 'ligament'
        return 'muscle'
    if sysz == 'joints': return 'disk' if re.search(r'intervertebral dis|disc|pulposus|anulus fibrosus', e, re.I) else 'ligament'
    if sysz == 'cardiovascular':
        if '> Heart' in ' > '.join(en_of(x) for x in c) or re.search(r'valve|ventricle|atrium|auricle|septum|cusp|papillary|chordae', e, re.I): return 'organ'
        return 'vein' if 'Venous system' in ce or re.search(r'\bvein|sinus|venous', e, re.I) else 'artery'
    if sysz == 'nervous':
        if 'Central nervous system' in ce: return 'brain'
        if len(c) > 1 and en_of(c[1]) == 'Sense organs': return 'organ'
        return 'nerve'
    if sysz == 'lymphoid': return 'lymph' if 'Lymph nodes' in ce else 'organ'
    return 'organ'
def zsys(i, kind):
    c = ' / '.join(en_of(x) for x in chain(i)); e = en_of(i)
    if kind in ('bone', 'tooth', 'cartilage', 'disk'): return 'resp' if re.search(r'laryng|nasal cart|alar', c + e, re.I) and kind == 'cartilage' else 'esq'
    if kind == 'muscle': return 'mus'
    if kind in ('fascia', 'bursa'): return 'art'
    if kind == 'ligament': return 'art'
    if kind in ('artery', 'vein'): return 'cv'
    if kind == 'brain': return 'snc'
    if kind == 'nerve': return 'sna' if re.search(r'Autonomic|sympath|vagus|splanchnic', c + e, re.I) and not re.search(r'Cranial', c) else 'snp'
    if kind == 'lymph': return 'lin'
    for pat, sy in [('Heart', 'cv'), ('Ear|Eye', 'sen'), ('Lymphoid', 'lin'), ('Digestive|Peritoneal|Mouth|Abdominopelvic', 'dig'), ('Respiratory|Pleura|Thoracic cavity', 'resp'),
                    ('Urinary', 'uri'), ('Endocrine', 'endo'), ('Genital', 'rep'), ('Meninges|Central', 'snc')]:
        if re.search(pat, c): return sy
    return 'dig'

CLS = {'bone': 'sk', 'tooth': 'sk', 'cartilage': 'sk', 'disk': 'sk', 'muscle': 'mu', 'ligament': 'li', 'fascia': 'li', 'bursa': 'li', 'brain': 'cns', 'nerve': 'ne', 'artery': 'ar', 'vein': 've', 'organ': 'or', 'lymph': 'ly'}
COMPAT = {'sk': {'sk'}, 'mu': {'mu'}, 'li': {'li'}, 'cns': {'cns'}, 'ne': {'ne'}, 'ar': {'ar', 've'}, 've': {'ve', 'ar'}, 'or': {'or'}, 'ly': set()}
GCLS = {'sk': {'sk'}, 'mu': {'mu'}, 'li': set(), 'cns': {'cns'}, 'ne': {'ne'}, 'ar': {'ar'}, 've': {'ve'}, 'or': {'or'}, 'ly': set()}
# grupos base del modelo grueso por clase
def coarse_cls(g):
    if re.match(r'(skull|mandible|teeth|spine_|sternum|ribs_|costal_cart|clavicle|scapula|humerus|forearm_[lr]|hand_[lr]|pelvis$|femur|patella|lower_leg|foot_[lr])', g): return 'sk'
    if re.search(r'muscle|deltoid|trapezius|rotator|calf|adductor|gluteal|iliopsoas|quadriceps|hamstring|intercostal|diaphragm|pelvic_floor', g): return 'mu'
    if re.match(r'(aorta|arteries_|carotid|coronary)', g): return 'ar'
    if re.match(r'(veins_|vena_cava)', g): return 've'
    if g == 'pulmonary_vessels': return 'pv'
    if g in ('brain', 'cerebellum', 'brainstem', 'spinal_cord'): return 'cns'
    if g == 'cranial_nerves': return 'ne'
    if g in ('skin',): return None
    return 'or'
CTREE = {g: (coarse_cls(g), cKDTree(P)) for g, P in CO.items() if coarse_cls(g)}

# árbol global de las piezas BodyParts3D
bkeys = [k for k in BP if k in DN]; bl = np.concatenate([np.full(len(BP[k]), j) for j, k in enumerate(bkeys)]); BT = cKDTree(np.concatenate([BP[k] for k in bkeys]))
bcls = np.array([CLS.get(DN[k][3], 'or') for k in bkeys])
rng = np.random.default_rng(1)
STOP = {'rib', 'of', 'the', 'muscle', 'muscles', 'bone', 'bones', 'left', 'right', 'tooth', 'set', 'and', 'proper'}
SYN = [(r'\badrenal\b', 'suprarenal'), (r'\boesophagus\b', 'esophagus'), (r'\bperoneal\b', 'fibular'), (r'vermiform appendix', 'appendix'), (r'\bglands?\b', ''), (r'\bproper\b', '')]
def nkey(e):
    e = e.lower().replace('-', ' ')
    for a_, b_ in SYN: e = re.sub(a_, b_, e)
    side = 'l' if re.search(r'\bleft\b', e) else 'r' if re.search(r'\bright\b', e) else ''
    t = [w for w in re.findall(r'[a-z0-9]+', e) if w not in STOP]
    return ' '.join(sorted(t)), side
BYNAME = {}
for k in bkeys: BYNAME.setdefault(nkey(DN[k][1]), k)
def samp(P, n=300): return P if len(P) <= n else P[rng.choice(len(P), n, replace=False)]

MALE_ONLY = re.compile(r'\btestic|\btestis|penis|penile|scrot|seminal|deferen|epididym|prostat|cavernos|spongios|glans|bulbourethral|cremaster|spermatic', re.I)
SIDE_ES = {('m', 0): ('derecho', 'izquierdo'), ('f', 0): ('derecha', 'izquierda'), ('m', 1): ('derechos', 'izquierdos'), ('f', 1): ('derechas', 'izquierdas')}

def head_gender(la, es):
    t = re.findall(r"[A-Za-z]+", la)
    if t and t[0].lower() in N: _, g, pl = N[t[0].lower()]; return g, pl
    w = es.split(' ')[0].lower()
    return ('f' if w.endswith('a') or w.endswith('ión') or w.endswith('ez') else 'm'), (1 if w.endswith('s') and not w.endswith('is') else 0)

def names(i):
    e = en_of(i).strip().rstrip('.').replace('*', '').replace("'", '').strip(); l = la_of(i).strip()
    if not e or '?' in e: return None
    side = ST[i].get('side') or ('r' if i.endswith('_r') else 'l' if i.endswith('_l') else None)
    if side in ('left', 'L'): side = 'l'
    if side in ('right', 'R'): side = 'r'
    if l and not re.search(r'[?]', l):
        es = translate(l); g, pl = head_gender(l, es)
    else:
        es = EN_ES.get(e) or EN_ES.get(e.lower())
        if not es and known(e): es = translate(e)
        if not es: MISSING.add('EN:' + e); es = e
        g, pl = head_gender(e if known(e) else '', es); l = ''
    if side in ('l', 'r') and not re.search(r'derech|izquierd', es):
        d, z = SIDE_ES[(g, pl)]; es = f'{es} {d if side == "r" else z}'; e = f'{e} ({"right" if side == "r" else "left"})'
    return es, e, l, side

BPLA = {}; MUS = []; ORG = []; out = {}; dump = []; groups = {}; stat = collections.Counter(); dropped = collections.defaultdict(list)
cover_add = collections.defaultdict(list)
for i, (P, I) in Z.items():
    if i not in ST: continue
    nm = names(i)
    if not nm: stat['sin nombre'] += 1; continue
    kind = zkind(i); cl = CLS[kind]; sy = zsys(i, kind)
    sp = samp(P)
    nk = nkey(nm[1])
    if nk in BYNAME or (kind == 'tooth'):
        if nk in BYNAME and nm[2] and not DN[BYNAME[nk]][2]: BPLA[BYNAME[nk]] = nm[2]  # latín (TA) de Z-Anatomy para la pieza BodyParts3D equivalente
        stat['duplicado por nombre ' + sy] += 1; dropped['nombre'].append((nm[0], DN[BYNAME[nk]][0] if nk in BYNAME else 'diente')); continue
    # ---- duplicados frente a BodyParts3D
    d, l = BT.query(sp, k=1); l = bl[l]; ok = np.isin(bcls[l], list(COMPAT[cl]))
    thr = 0.008 if cl == 'sk' else 0.005
    near = (d < thr) & ok; fz = near.mean()
    dup = False
    if fz >= 0.55:
        cnt = collections.Counter(l[near]); cov = [bkeys[j] for j, c in cnt.items() if c >= 0.1 * len(sp)]
        if cov:
            zt = cKDTree(P); bs = np.concatenate([samp(BP[k], 200) for k in cov]); fb = (zt.query(bs, k=1)[0] < thr).mean()
            ext = lambda Q: np.linalg.norm(Q.max(0) - Q.min(0))
            ratio = ext(P) / max(ext(np.concatenate([BP[k] for k in cov])), 1e-4)
            if fb >= 0.5 or (fz >= 0.85 and ratio >= 0.5): dup = True; dropped[sy].append((nm[0], DN[cov[0]][0], round(fz, 2), round(fb, 2), round(ratio, 2)))
    if not dup and cl in ('or', 'cns'):
        # órganos remodelados en Z-Anatomy: comparar a 12 mm (forma algo distinta) y exigir tamaño parecido
        near12 = (d < 0.012) & ok; f12 = near12.mean()
        if f12 >= 0.7:
            cnt = collections.Counter(l[near12]); cov = [bkeys[j] for j, c in cnt.items() if c >= 0.1 * len(sp)]
            if cov:
                zt = cKDTree(P); bs = np.concatenate([samp(BP[k], 200) for k in cov]); fb12 = (zt.query(bs, k=1)[0] < 0.012).mean()
                ext = lambda Q: np.linalg.norm(Q.max(0) - Q.min(0)); ratio = ext(P) / max(ext(np.concatenate([BP[k] for k in cov])), 1e-4)
                ORG.append((nm[0], DN[cov[0]][0], round(f12, 2), round(fb12, 2), round(ratio, 2)))
                surf = re.search(r'gyr|sulc|lobule|pole|cuneus|fissure|insula|vermis|olive|pyramid|peduncle|pons|midbrain|mesenceph|medulla oblongata|cerebell|white matter|folium|tuber|uvula|nodule|flocculus|culmen|declive|lingula|ala of|cusp|leaflet|valve|valv|semilunar|ventricle|atrium|lat_fis', nm[1], re.I) and not re.search(r'nucleus|nuclei', nm[1], re.I)
                if (fb12 >= 0.6 and ratio >= 0.6) or (surf and f12 >= 0.7 and ratio >= 0.12): dup = True; ORG[-1] = ORG[-1] + ('DUP',)
    if not dup and cl == 'mu':
        near8 = (d < 0.008) & ok; f8 = near8.mean()
        if f8 >= 0.5:
            cnt = collections.Counter(l[near8]); cov = [bkeys[j] for j, c in cnt.items() if c >= 0.1 * len(sp)]
            if cov: MUS.append((nm[0], DN[cov[0]][0], round(f8, 2)))
            if cov and f8 >= 0.6: dup = True  # parte/cabeza de un músculo que ya existe → evita superficies superpuestas
    if dup: stat['duplicado ' + sy] += 1; continue
    # ---- grupo base compatible (≥50 % de la superficie a < 1,5 cm)
    best, bf, fg, ff = None, 0, None, -1
    for g, (gc, t) in CTREE.items():
        f = (t.query(sp, k=1, distance_upper_bound=0.015)[0] < 0.015).mean()
        if f > ff: fg, ff = g, f
        ok = gc in GCLS[cl] or (gc == 'pv' and cl in ('ar', 've') and re.search(r'pulmon', ' '.join(en_of(x) for x in chain(i)), re.I))
        if ok and f > bf: best, bf = g, f
    if ff <= 0: fg = min(CTREE, key=lambda g: np.linalg.norm(CO[g].mean(0) - P.mean(0)))
    c = chain(i); tgid = c[2] if len(c) > 2 else c[-1]
    tg = 'zg_' + re.sub(r'\W', '_', tgid.split('.', 1)[-1])
    if tg not in groups:
        ge = en_of(tgid); gl = la_of(tgid)
        groups[tg] = [translate(gl) if gl else (EN_ES.get(ge) or ge), ge, gl]
    group = best if bf >= 0.5 else tg
    key = 'z_' + re.sub(r'\W', '_', i.split('.', 1)[-1])
    es, e, la, side = nm
    extra = {'sys': sy, 'z': 1}
    if group != tg: extra['tg'] = tg
    if group == tg: extra['fg'] = fg
    if MALE_ONLY.search(e) or 'Male genital' in ' '.join(en_of(x) for x in c): extra['male'] = 1
    if kind == 'organ' and re.search(r'segment', e, re.I) and re.search(r'liver|hepat', ' '.join(en_of(x) for x in c) + e, re.I): stat['segmento hepático (ya existe)'] += 1; continue
    out[key] = [es, e, la, kind, group, '', 0, extra]
    dump.append((key, P, I)); stat['nuevo ' + sy] += 1
    if group == best: cover_add[group].append(P)

print(json.dumps(stat, ensure_ascii=False, indent=0), file=sys.stderr)
for sy, L in dropped.items(): print(sy, len(L), L[:6], file=sys.stderr)
[print('MUS', o, file=sys.stderr) for o in MUS]
print('faltan (latín sin diccionario):', len([m for m in MISSING if not m.startswith('EN:')]), file=sys.stderr)
open(S + '/z/missing.txt', 'w').write('\n'.join(sorted(MISSING)))
open(A + '/src/data/bp3d-latin.js', 'w').write('// Nombres latinos (Terminologia Anatomica, vía Z-Anatomy) para piezas BodyParts3D que no traían latín; emparejadas por nombre inglés y lado (tools/z-merge.py)\nexport default ' + json.dumps(BPLA, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('latín añadido a piezas BP3D:', len(BPLA), file=sys.stderr)
# ---- volcado alineado para empaquetar
head = []; bufs = []
for key, P, I in dump:
    head.append({'id': key, 'n': len(P), 'ni': len(I)}); bufs += [P.astype(np.float32).tobytes(), I.astype(np.uint32).tobytes()]
json.dump(head, open(S + '/z/zal.json', 'w')); open(S + '/z/zal.bin', 'wb').write(b''.join(bufs))
# ---- nombres
open(A + '/src/data/z-names.js', 'w').write('// Estructuras añadidas desde Z-Anatomy (CC BY-SA 4.0), generado por tools/z-merge.py. [es, en, latín, tipo, grupo base, color, conservar, extra]\n'
    'export const ZN = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\nexport const ZG = ' + json.dumps(groups, ensure_ascii=False, separators=(',', ':')) + ';\n')
# ---- cobertura de grupos base con las nuevas piezas
old = json.loads(re.sub(r'^.*?export default ', '', open(A + '/src/data/detail-cover.js').read(), flags=re.S).rstrip().rstrip(';'))
bygrp = collections.defaultdict(list)
for k in bkeys: bygrp[DN[k][4]].append(BP[k])
for g, L in cover_add.items(): bygrp[g] += L
new = dict(old)
for g, L in bygrp.items():
    if g not in CO: continue
    t = cKDTree(np.concatenate(L)); sp = samp(CO[g], 3000)
    new[g] = round(float((t.query(sp, k=1)[0] < 0.009).mean()), 3)
    if abs(new[g] - old.get(g, 0)) > 0.02: print('cobertura', g, old.get(g), '→', new[g], file=sys.stderr)
open(A + '/src/data/detail-cover.js', 'w').write('// Fracción de la superficie de cada grupo base cubierta por piezas detalladas (tools/detail.mjs + tools/z-merge.py)\nexport default ' + json.dumps(new) + ';\n')
