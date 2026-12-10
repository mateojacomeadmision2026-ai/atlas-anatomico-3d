# Limpia los paquetes de mallas: elimina triángulos degenerados (índices repetidos o área ~0) y vértices sin uso,
# y vuelve a codificar con el mismo formato que decodifica src/scene.js (posiciones uint16 cuantizadas con delta + índices delta + gzip).
# Uso: python3 tools/clean_packs.py assets/detail-male.bin.gz assets/z-male.bin.gz
import json, gzip, struct, sys
import numpy as np

def decode(path):
    u8 = gzip.decompress(open(path, 'rb').read())
    hl = struct.unpack_from('<I', u8, 0)[0]; head = json.loads(u8[4:4 + hl]); off = (4 + hl + 3) & ~3; out = []
    for p in head:
        D = np.frombuffer(u8, dtype=np.uint16, count=p['n'] * 3, offset=off); off = (off + p['n'] * 6 + 3) & ~3
        I = np.frombuffer(u8, dtype=np.uint32 if p['big'] else np.uint16, count=p['ni'], offset=off); off = (off + p['ni'] * (4 if p['big'] else 2) + 3) & ~3
        q = np.zeros((p['n'], 3), dtype=np.int64)
        for k in range(3): q[:, k] = np.cumsum(D[k * p['n']:(k + 1) * p['n']].astype(np.int64)) & 0xffff
        idx = (np.cumsum(I.astype(np.int64)) & (0xffffffff if p['big'] else 0xffff)).reshape(-1, 3)
        out.append((p, q, idx))
    return out

def encode(parts):
    hdr, blobs = [], []
    for p, q, idx in parts:
        n = len(q); D = np.zeros(n * 3, dtype=np.uint16)
        for k in range(3):
            v = q[:, k]; D[k * n:(k + 1) * n] = (np.diff(np.concatenate([[0], v])) & 0xffff).astype(np.uint16)
        big = n > 65535; flat = idx.reshape(-1).astype(np.int64)
        ID = (np.diff(np.concatenate([[0], flat])) & (0xffffffff if big else 0xffff)).astype(np.uint32 if big else np.uint16)
        hdr.append({'name': p['name'], 'n': n, 'ni': len(flat), 'big': bool(big), 'mn': p['mn'], 'mx': p['mx']}); blobs.append((D, ID))
    hb = json.dumps(hdr, separators=(',', ':')).encode()
    out = bytearray(struct.pack('<I', len(hb)) + hb); pad = lambda: out.extend(b'\0' * ((4 - len(out) % 4) % 4))
    pad()
    for D, ID in blobs: out.extend(D.tobytes()); pad(); out.extend(ID.tobytes()); pad()
    return gzip.compress(bytes(out), 9)

for path in sys.argv[1:]:
    parts = decode(path); tot = 0; res = []
    for p, q, idx in parts:
        pos = p['mn'] + q * ((np.array(p['mx']) - np.array(p['mn'])) / 65535)
        a, b, c = pos[idx[:, 0]], pos[idx[:, 1]], pos[idx[:, 2]]
        area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
        ok = (area > 1e-10) & (idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])
        tot += int((~ok).sum()); idx = idx[ok]
        if not len(idx): continue
        used = np.unique(idx); remap = np.full(len(q), -1, dtype=np.int64); remap[used] = np.arange(len(used))
        res.append((p, q[used], remap[idx]))
    open(path, 'wb').write(encode(res))
    print(f'{path}: eliminados {tot} triángulos degenerados; piezas {len(res)}')
