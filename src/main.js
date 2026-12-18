import {partner,practice,scores} from './education/practice.js';
import {panel as diagnosticPanel,bindMonitor} from './ui/diagnostics.js';
import { Viewer, LAYER_NAMES } from './scene.js';
// la versión de artefacto no trae <body> propio (lo añade la plataforma); si se abre suelta, se crea
if (!document.body) document.documentElement.appendChild(document.createElement('body'));
import { SYSTEMS, SYS, STRUCT, shortName } from './data/meta.js';
import C1 from './data/content1.js';
import C2 from './data/content2.js';
import C3 from './data/content3.js';
import D1 from './data/diseases1.js';
import D2 from './data/diseases2.js';
import D3 from './data/diseases3.js';
import { SRC, msdTopic } from './data/sources.js';
import { SYS_INTRO, REGIONS, fetalNote } from './data/tours.js';
import DN from './data/detail-names.js';
import { MUSCLES, BONES, ORGAN_PARTS, VESSELS, TOOTH_INFO } from './data/detail-info.js';
import { createGames } from './games.js';
import { createLabs } from './labs.js';
import COVER from './data/detail-cover.js';
import { ZN, ZG } from './data/z-names.js';
import { MUSCLES2, MUSCLE_ALIAS, BONES2 } from './data/detail-info2.js';
import SEXX from './data/sex-xform.js';
import { SWAPS, REVIEW } from './data/laterality-fixes.js';
import BPLA from './data/bp3d-latin.js';
import { NullViewer } from './nullviewer.js';
import { makeAI, AI_PROVIDERS } from './ai.js';
import { shotsAll, shotPut, shotDel, makeBackup, validateBackup, restoreBackup, applyPendingRestore, wipeAll, download, ankiCSV } from './notebook.js';
import {setCatalog} from './core/validation.js';
// correcciones de lateralidad verificadas (tools/audit_laterality.py): se intercambian los nombres del par
for (const [a, b] of SWAPS) for (const T of [DN, ZN]) if (T[a] && T[b]) { const t = T[a]; T[a] = T[b]; T[b] = t; }
Object.assign(MUSCLES, MUSCLES2); Object.assign(BONES, BONES2);

// ---------------------------------------------------------------- utilidades
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const first = (t, n = 1) => { const s = String(t || ''); const re = /\.\s+/g; let m, c = 0; while ((m = re.exec(s))) { if (++c === n) return s.slice(0, m.index + 1); } return s; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('atlas3d.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('atlas3d.' + k, JSON.stringify(v)); } catch(e) { console.warn('No se pudo guardar',k,e); toast('No se pudo guardar. Revisa el espacio local.'); } },
};
const CONTENT = { ...C1, ...C2, ...C3 };
const DISEASES = [...D1, ...D2, ...D3].sort((a, b) => b.p - a.p);
const DIS = Object.fromEntries(DISEASES.map(d => [d.id, d]));
// ---- piezas detalladas (BodyParts3D): se integran en STRUCT ----
const KIND_ES = { bone: 'Hueso', tooth: 'Diente', cartilage: 'Cartílago', disk: 'Disco intervertebral', muscle: 'Músculo', ligament: 'Ligamento / tendón', fascia: 'Fascia / aponeurosis / tabique', bursa: 'Bolsa sinovial / vaina tendinosa', brain: 'Encéfalo', nerve: 'Nervio', artery: 'Arteria', vein: 'Vena', organ: 'Parte de órgano', lymph: 'Ganglio linfático' };
for (const [k, [es, en, la, kind, group, col, keep, extra]] of Object.entries(DN)) {
  const g = STRUCT[group]; const gsys = g?.sys;
  let sys = { bone: 'esq', tooth: 'esq', cartilage: 'esq', disk: 'esq', ligament: 'art', brain: 'snc', nerve: 'snp', artery: 'cv', vein: 'cv' }[kind];
  if (kind === 'muscle') sys = gsys && !['mus', 'esq', 'art'].includes(gsys) ? gsys : 'mus';
  if (kind === 'organ') sys = gsys || 'dig';
  if (kind === 'nerve' && /optic|óptic/i.test(en)) sys = 'sen';
  if (group === 'teeth') sys = 'esq';
  const layer = sys === 'mus' ? 1 : (sys === 'esq' || sys === 'art') ? 2 : 3;
  STRUCT[k] = { key: k, base: k, es, la: la || BPLA[k] || '', laSrc: la ? 'bp3d' : BPLA[k] ? 'z' : null, en, sys, col, layer, reg: g?.reg, group, kind, keep, extra: extra || {}, detail: true, src: 'bp3d', review: REVIEW[k], also: kind === 'tooth' ? ['dig'] : [], side: /\bleft\b/i.test(en) ? 'l' : /\bright\b/i.test(en) ? 'r' : null };
}
// ---- estructuras añadidas desde Z-Anatomy (músculos de la cara y de la masticación, ligamentos, fascias, bolsas, nervios, vasos, ganglios linfáticos, surcos y circunvoluciones…) ----
const VG = {}; // grupos virtuales (estructuras sin equivalente en el modelo base)
const ZCOL = { bone: '#efe6d2', cartilage: '#b9d6d0', disk: '#b9d6d0', muscle: '#b4524b', ligament: '#9fcabf', fascia: '#d6c3a5', bursa: '#9cc3dd', brain: '#efc2b6', nerve: '#f2c94c', artery: '#c8323c', vein: '#3c63b8', lymph: '#6fbf73' };
const hsh = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
for (const [k, [es, en, la, kind, group, , keep, extra]] of Object.entries(ZN)) {
  const g = STRUCT[group]; const sys = extra.sys;
  let col = ZCOL[kind] || g?.col || SYS[sys]?.col || '#d9a0a0';
  if (kind === 'artery' && /pulmonary/i.test(en)) col = '#3c63b8'; if (kind === 'vein' && /pulmonary/i.test(en)) col = '#c8323c';
  if (kind === 'brain' && /sulcus|fissure|surco|cisura/i.test(en + es)) col = '#cf9585';
  if (kind === 'bone' && /sinus|cells/i.test(en)) col = '#bcd7e6';
  if (kind === 'muscle' || kind === 'brain' || kind === 'organ') col = shade(col, 0.9 + ((hsh(k) >>> 0) % 21) / 100);
  if (!g && ZG[group]) VG[group] = { es: ZG[group][0], en: ZG[group][1], la: ZG[group][2] };
  if (extra.tg && ZG[extra.tg]) VG[extra.tg] = { es: ZG[extra.tg][0], en: ZG[extra.tg][1], la: ZG[extra.tg][2] };
  const layer = sys === 'mus' ? 1 : (sys === 'esq' || sys === 'art') ? 2 : 3;
  if (kind === 'disk') { const m = (la || en).match(/([CTLS]\s?\d+)\s*-\s*([CTLS]?\s?\d+)/); if (m) extra.lvl = m[1].replace(/\s/, '') + '–' + m[2].replace(/\s/, ''); }
  STRUCT[k] = { key: k, base: k, es, la: la || '', laSrc: la ? 'z' : null, en, sys, col, layer, reg: g?.reg, group, kind, keep, extra, detail: true, z: true, src: 'z', review: REVIEW[k], also: [], side: /\bleft\b/i.test(en) ? 'l' : /\bright\b/i.test(en) ? 'r' : null };
}
// estructuras esquemáticas (procedurales) que se sustituyen por su versión anatómica real de Z-Anatomy
const PROC_Z = {
  p_thyroid: /^Thyroid gland$/, p_parathyroid: /parathyroid gland/, p_pineal: /^Pineal gland/, p_tonsils: /^Palatine tonsil/, p_bile_ducts: /^Bile duct$/, p_olfactory: /^Olfactory nerve/,
  p_inner_ear_l: /(semicircular canal|^Vestibule|^Scala|common bony limb).*\(left\)/i, p_inner_ear_r: /(semicircular canal|^Vestibule|^Scala|common bony limb).*\(right\)/i,
  p_middle_ear_l: /^(Malleus|Incus|Stapes|Tympanic membrane) \(left\)/, p_middle_ear_r: /^(Malleus|Incus|Stapes|Tympanic membrane) \(right\)/,
  p_vagus: /^Vagus nerve/, p_sympathetic: /^(Sympathetic trunk|Ganglia of sympathetic trunk)/, p_intercostal: /^Intercostal nerves/,
  p_brachial_plexus_l: /brachial plexus \(left\)/, p_brachial_plexus_r: /brachial plexus \(right\)/,
  ...Object.fromEntries(['l', 'r'].flatMap(sd => { const w = sd === 'l' ? 'left' : 'right'; return [['p_median_' + sd, new RegExp(`^Median nerve \\(${w}`)], ['p_ulnar_' + sd, new RegExp(`^Ulnar nerve \\(${w}`)], ['p_radial_' + sd, new RegExp(`^Radial nerve \\(${w}`)], ['p_femoral_' + sd, new RegExp(`^Femoral nerve \\(${w}`)], ['p_sciatic_' + sd, new RegExp(`^Sciatic nerve \\(${w}`)], ['p_tibial_' + sd, new RegExp(`^Tibial nerve \\(${w}`)], ['p_fibular_' + sd, new RegExp(`^(Common|Deep|Superficial) fibular nerve \\(${w}`)], ['p_knee_lig_' + sd, new RegExp(`(cruciate|collateral) ligament.*\\(${w}`)], ['p_inguinal_lig_' + sd, new RegExp(`^Inguinal ligament \\(${w}`)]]; })),
};
const PROC_LYMPH = { p_ln_cervical_l: /cervical|jugul|submandib|submental|parotid|occipital|mastoid|retropharyn/i, p_ln_cervical_r: /cervical|jugul|submandib|submental|parotid|occipital|mastoid|retropharyn/i, p_ln_axillary_l: /axillar|pectoral|subscapular|humeral|apical|central nodes|brachial/i, p_ln_axillary_r: /axillar|pectoral|subscapular|humeral|apical|central nodes|brachial/i, p_ln_inguinal_l: /inguinal|lacunar/i, p_ln_inguinal_r: /inguinal|lacunar/i, p_ln_mediastinal: /tracheobronch|paratracheal|mediastin|pericard|bronchopulm|pulmonary|azygos|ligamentum arteriosum|prevertebral|phrenic|parasternal|intercostal/i, p_ln_abdominal: /aortic|caval|lumbar|coeliac|celiac|gastric|hepatic|splenic|pancrea|pylor|iliac/i, p_ln_mesenteric: /mesenteric|colic|ileocolic|juxtaintestinal|caecal|cecal|appendicular|sigmoid|rectal/i };
function linkProcedural() {
  const z = [...viewer.S.keys()].filter(k => STRUCT[k]?.z);
  const side = (k, pk) => !/_[lr]$/.test(pk) || STRUCT[k].side === pk.slice(-1) || !STRUCT[k].side;
  for (const [pk, re] of Object.entries(PROC_Z)) { const keys = z.filter(k => re.test(STRUCT[k].en)); if (keys.length) viewer.linkGroup(pk, keys); }
  for (const [pk, re] of Object.entries(PROC_LYMPH)) { const keys = z.filter(k => STRUCT[k].kind === 'lymph' && re.test(STRUCT[k].en) && side(k, pk)); if (keys.length) viewer.linkGroup(pk, keys); }
}
// capas de la pared abdominal que en el modelo coinciden en el mismo plano: orden de superficial (3) a profundo (0)
for (const [re, zo] of [[/external_abdominal_oblique/, 3], [/rectus_abdominis/, 2], [/internal_abdominal_oblique/, 1], [/transversus_abdominis|pyramidalis/, 0]])
  for (const k of Object.keys(ZN)) if (re.test(k)) STRUCT[k].zo = zo;
// sinónimos de uso docente (epónimos y nombres alternativos); se asignan por coincidencia con el nombre en español
const SYN_RULES = [
  [/^trompa auditiva/i, ['trompa de Eustaquio']], [/conducto parot[ií]deo/i, ['conducto de Stenon']], [/conducto submandibular/i, ['conducto de Wharton']],
  [/trompa uterina|tuba uterina/i, ['trompa de Falopio', 'salpinge']], [/r[oó]tula/i, ['patela']], [/peron[eé]/i, ['fíbula']], [/c[uú]bito/i, ['ulna']], [/astr[aá]galo/i, ['talus']],
  [/cisura lateral/i, ['cisura de Silvio']], [/^surco central/i, ['cisura de Rolando']], [/acueducto del mesenc[eé]falo/i, ['acueducto de Silvio']], [/^hip[oó]fisis/i, ['glándula pituitaria']],
  [/platisma/i, ['músculo cutáneo del cuello']], [/ligamento inguinal/i, ['ligamento de Poupart', 'arco crural']], [/epipl[oó]n/i, ['omento']], [/vejiga biliar|ves[ií]cula biliar/i, ['vesícula biliar']],
  [/n[uú]cleo pulposo/i, ['núcleo gelatinoso']], [/ap[eé]ndice vermiforme/i, ['apéndice cecal']], [/esternocleidomastoideo/i, ['ECM', 'SCM']], [/gastrocnemio/i, ['gemelos']],
  [/^ventr[ií]culo cuarto|cuarto ventr[ií]culo/i, ['IV ventrículo']], [/nervio vago/i, ['neumogástrico', 'par craneal X']], [/nervio facial/i, ['par craneal VII']], [/nervio trig[eé]mino/i, ['par craneal V']],
  [/nervio [oó]ptico/i, ['par craneal II']], [/oculomotor/i, ['motor ocular común', 'par craneal III']], [/nervio troclear/i, ['patético', 'par craneal IV']], [/nervio abducens/i, ['motor ocular externo', 'par craneal VI']],
  [/hipogloso/i, ['par craneal XII']], [/glosofar[ií]ngeo/i, ['par craneal IX']], [/nervio accesorio/i, ['espinal', 'par craneal XI']], [/vestibulococlear/i, ['estatoacústico', 'par craneal VIII']],
  [/nervio ci[aá]tico/i, ['nervio isquiático']], [/arteria femoral profunda|profunda del muslo/i, ['arteria femoral profunda']], [/v[aá]lvula tric[uú]spide|auriculoventricular derecha/i, ['válvula tricúspide']],
  [/v[aá]lvula mitral|auriculoventricular izquierda/i, ['válvula mitral', 'válvula bicúspide']], [/atrio/i, ['aurícula']], [/^estribo/i, ['stapes']], [/^martillo/i, ['malleus']], [/^yunque/i, ['incus']],
  [/sustancia negra/i, ['locus niger']], [/cuerpo amigdalino/i, ['amígdala cerebral']], [/glándula seminal/i, ['vesícula seminal']], [/cigom[aá]tico/i, ['malar']],
];
for (const t of Object.values(STRUCT)) { const sy = []; for (const [re, list] of SYN_RULES) if (re.test(t.es)) sy.push(...list); if (sy.length) t.syn = [...new Set(sy)]; }
const ZCOUNT = Object.keys(ZN).length, DCOUNT = Object.keys(DN).length + ZCOUNT;
// transformación hombre → mujer de las piezas de Z-Anatomy (modelo masculino):
// órganos con grupo base → afín de su grupo; el resto → mezcla suave (IDW) de las afines de huesos y músculos cercanos,
// para que piezas vecinas (p. ej. músculos de la cara) se deformen de forma coherente.
const affSc = b => [0, 1, 2].map(k => { const ma = b[3 + k] - b[k]; return ma > 0.004 ? (b[9 + k] - b[6 + k]) / ma : 1; });
const BONE_RE = /^(skull|mandible|spine_|sternum|ribs_|clavicle|scapula|humerus|forearm_[lr]$|hand_[lr]$|pelvis$|femur|patella|lower_leg|foot_[lr]$)/;
const MUSC_RE = /muscle|deltoid|trapezius|rotator|calf|adductor|gluteal|iliopsoas|quadriceps|hamstring|intercostal|diaphragm|pelvic_floor/;
const frame = re => Object.entries(SEXX).filter(([g]) => re.test(g)).map(([g, b]) => ({ g, b, sc: affSc(b) }));
const FRAME_HEAD = frame(/^(skull|mandible)$/), FRAME_BODY = frame(new RegExp(BONE_RE.source + '|' + MUSC_RE.source));
const HEAD_Y = SEXX.mandible ? SEXX.mandible[1] : 1.45; // por encima del borde inferior de la mandíbula (hombre) = cabeza
const MALE_ONLY = /\btestic|\btestis|penis|penile|scrot|seminal|deferen|epididym|prostat|cavernos|spongios|glans|bulbourethral|cremaster|spermatic/i;
const maleOnly = k => { const z = STRUCT[k]; return !z || z.extra?.male || MALE_ONLY.test(z.en) || z.group === 'reproductive' || z.group === 'prostate'; };
const OWN_AFF = new Set(['heart', 'lung_l', 'lung_r', 'liver', 'stomach', 'spleen', 'pancreas', 'kidney_l', 'kidney_r', 'adrenal_l', 'adrenal_r', 'bladder', 'colon', 'small_intestine', 'appendix', 'gallbladder', 'esophagus', 'trachea', 'bronchi', 'thymus', 'ureter_l', 'ureter_r', 'aorta', 'vena_cava_inferior', 'vena_cava_superior', 'pulmonary_vessels', 'coronary_arteries', 'brain', 'cerebellum', 'brainstem']);
const FRAME_BONE = frame(BONE_RE);
// rejilla de la piel femenina para mantener músculos y huesos por dentro
let SKG = null;
function skinGrid() {
  const s = viewer.S.get('skin'); if (!s) return null; const g = s.mesh.geometry;
  if (SKG && SKG.g === g) return SKG;
  if (!g.attributes.normal) g.computeVertexNormals();
  const P = s.origPos || g.attributes.position.array, N = g.attributes.normal.array, cs = 0.025, map = new Map();
  const key = (x, y, z) => ((Math.floor(x / cs) + 512) * 1024 + (Math.floor(y / cs) + 512)) * 1024 + (Math.floor(z / cs) + 512);
  const n = P.length / 3;
  for (let i = 0; i < n; i++) { const k = key(P[3 * i], P[3 * i + 1], P[3 * i + 2]); let a = map.get(k); if (!a) map.set(k, a = []); a.push(i); }
  // la orientación de las normales del modelo no es fiable: se orientan hacia el lado convexo (fuera del centroide local)
  const ON = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; let sx = 0, sy = 0, sz = 0, c = 0;
    const gx = Math.floor(x / cs), gy = Math.floor(y / cs), gz = Math.floor(z / cs);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) {
      const L = map.get(((gx + a + 512) * 1024 + (gy + b + 512)) * 1024 + (gz + d + 512)); if (!L) continue;
      for (const j of L) { const dx = P[3 * j] - x, dy = P[3 * j + 1] - y, dz = P[3 * j + 2] - z; if (dx * dx + dy * dy + dz * dz < 0.0025) { sx += P[3 * j]; sy += P[3 * j + 1]; sz += P[3 * j + 2]; c++; } }
    }
    let nx = N[3 * i], ny = N[3 * i + 1], nz = N[3 * i + 2];
    if (c > 3 && (x - sx / c) * nx + (y - sy / c) * ny + (z - sz / c) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    ON[3 * i] = nx; ON[3 * i + 1] = ny; ON[3 * i + 2] = nz;
  }
  return SKG = { g, P, N: ON, cs, map, key, flip: 1 };
}
function keepInsideSkin(pos, M = 0.003, torso = false, maxPush = 0.012) {
  const G = skinGrid(); if (!G) return; const { P, N, cs, map, flip } = G;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2]; let best = -1, bd = 1e9;
    const rl = Math.hypot(x, z + 0.02) || 1, rx = x / rl, rz = (z + 0.02) / rl;
    const cx = Math.floor(x / cs), cy = Math.floor(y / cs), cz = Math.floor(z / cs);
    for (let r = 1; r <= 4 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) {
      if (r > 1 && Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) < r) continue;
      const L = map.get(((cx + a + 512) * 1024 + (cy + b + 512)) * 1024 + (cz + c + 512)); if (!L) continue;
      for (const j of L) {
        if (torso && (N[3 * j] * rx + N[3 * j + 2] * rz) * flip < 0.15) continue; // en el tronco, solo piel que mira hacia fuera del eje
        const dx = x - P[3 * j], dy = y - P[3 * j + 1], dz = z - P[3 * j + 2]; const d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = j; }
      }
    }
    if (best < 0) continue;
    const nx = N[3 * best] * flip, ny = N[3 * best + 1] * flip, nz = N[3 * best + 2] * flip;
    const d = (x - P[3 * best]) * nx + (y - P[3 * best + 1]) * ny + (z - P[3 * best + 2]) * nz;
    if (d > -M && d < maxPush) { const t = d + M; pos[i] -= nx * t; pos[i + 1] -= ny * t; pos[i + 2] -= nz * t; }
  }
}
function femaleXf(pos, key) {
  const z = STRUCT[key];
  let cy = 0; for (let i = 1; i < pos.length; i += 3) cy += pos[i]; cy /= pos.length / 3;
  const head = cy > HEAD_Y && !/^(spine_|neck_muscles|carotid)/.test(z.group);
  if (!head && OWN_AFF.has(z.group) && SEXX[z.group]) {
    const b = SEXX[z.group]; const sc = affSc(b);
    for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) pos[i + k] = b[6 + k] + (pos[i + k] - b[k]) * sc[k];
    return;
  }
  const F = head ? FRAME_HEAD : FRAME_BONE; const n = F.length, w = new Float64Array(n);
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], zz = pos[i + 2]; let ws = 0, ox = 0, oy = 0, oz = 0;
    for (let j = 0; j < n; j++) {
      const b = F[j].b; const dx = Math.max(b[0] - x, 0, x - b[3]), dy = Math.max(b[1] - y, 0, y - b[4]), dz = Math.max(b[2] - zz, 0, zz - b[5]);
      const wt = 1 / (dx * dx + dy * dy + dz * dz + 0.0004) ** 2; w[j] = wt; ws += wt;
    }
    for (let j = 0; j < n; j++) {
      const f = w[j] / ws; if (f < 1e-4) continue; const { b, sc } = F[j];
      ox += f * (b[6] + (x - b[0]) * sc[0]); oy += f * (b[7] + (y - b[1]) * sc[1]); oz += f * (b[8] + (zz - b[2]) * sc[2]);
    }
    pos[i] = ox; pos[i + 1] = oy; pos[i + 2] = oz;
  }
  fitSkin(pos, key);
}
// mantiene dentro de la piel músculos, huesos, vasos y nervios superficiales (ambos sexos)
function fitSkin(pos, key) {
  const z = STRUCT[key]; if (!(z.layer <= 2 || ['artery', 'vein', 'nerve', 'lymph'].includes(z.kind))) return;
  let cx = 0, cy = 0; for (let i = 0; i < pos.length; i += 3) { cx += Math.abs(pos[i]); cy += pos[i + 1]; } cx /= pos.length / 3; cy /= pos.length / 3;
  const hy = SEXX.mandible ? SEXX.mandible[viewer.sex === 'female' ? 7 : 1] : HEAD_Y;
  if (cy > hy - 0.02) return; // cara y cráneo: la piel es muy fina y la corrección aplastaría los músculos contra el hueso
  const torso = cx < 0.16 && cy > 0.75 && cy < hy;
  keepInsideSkin(pos, ['artery', 'vein', 'nerve', 'lymph'].includes(z.kind) ? 0.0045 : 0.003, torso, viewer.sex === 'female' ? 0.01 : 0.012);
}
const KEEP_ALWAYS = new Set(['skin', 'spinal_cord', 'mandible']);
const GROUP_KEEP = { has: g => KEEP_ALWAYS.has(g) || !((COVER[g] || 0) >= 0.6) };
const enBase = s => s.en.toLowerCase().replace(/\((left|right)\)/g, '').replace(/\b(left|right)\b/g, '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
function muscleKey(b) {
  const al = MUSCLE_ALIAS[b] || MUSCLE_ALIAS[b.replace(/ muscles?$/, '')]; if (al && MUSCLES[al]) return al;
  b = b.replace(/^set of /, '').replace(/^(first|second|third|fourth) /, '').replace(/ of (left |right )?(hand|foot)$/, m => m.replace(/(left |right )/, ''));
  if (MUSCLES[b]) return b;
  let m = b.match(/^.*?(?:head|part|belly|parts) of (.+)$/); if (m) { const r = MUSCLES[m[1]] ? m[1] : muscleKey(m[1]); if (r) return r; }
  b = b.replace(/ muscles?$/, ''); if (MUSCLES[b]) return b;
  if (MUSCLE_ALIAS[b] && MUSCLES[MUSCLE_ALIAS[b]]) return MUSCLE_ALIAS[b];
  if (MUSCLES[b + ' of hand']) return b + ' of hand';
  if (/interossei? of hand|interosseous of hand/.test(b)) return b.includes('palmar') ? 'palmar interossei of hand' : 'dorsal interossei of hand';
  if (/lumbricals? of hand/.test(b)) return 'lumbricals of hand';
  return null;
}
function boneKey(b) {
  if (BONES[b]) return b;
  if (/cervical vertebra/.test(b)) return 'cervical vertebra'; if (/thoracic vertebra/.test(b)) return 'thoracic vertebra'; if (/lumbar vertebra/.test(b)) return 'lumbar vertebra';
  if (/ rib$/.test(b)) return 'rib'; if (/phalanx/.test(b)) return 'phalanx'; if (/metacarpal/.test(b)) return 'metacarpal bone'; if (/metatarsal/.test(b)) return 'metatarsal bone'; if (/cuneiform/.test(b)) return 'cuneiform bone';
  return null;
}
function highYield(s) {
  const b = enBase(s); const hy = []; let note = '';
  if (s.kind === 'muscle' || s.kind === 'organ' && /(head|part) of/.test(b)) {
    const m = MUSCLES[muscleKey(b)];
    if (m) { hy.push(['Origen', m[0]], ['Inserción', m[1]], ['Inervación', m[2]], ['Acción', m[3]]); if (m[4]) hy.push(['Irrigación', m[4]]); }
  }
  if (s.kind === 'bone') { const k = boneKey(b); const x = BONES[k]; if (x) hy.push(['Tipo', x[0]], ['Accidentes y referencias', x[1]], ['Articulaciones', x[2]], ['Clínica', x[3]]); }
  if (s.kind === 'tooth') { const t = TOOTH_INFO[s.extra.pos]; hy.push(['Notación FDI', `Pieza ${s.extra.fdi} (cuadrante ${Math.floor(s.extra.fdi / 10)}: ${{ 1: 'superior derecho', 2: 'superior izquierdo', 3: 'inferior izquierdo', 4: 'inferior derecho' }[Math.floor(s.extra.fdi / 10)]})`], ['Características', t[1]], ['Inervación', s.extra.jaw === 'superior' ? 'Nervios alveolares superiores (V2, maxilar)' : 'Nervio alveolar inferior (V3, mandibular)'], ['Irrigación', s.extra.jaw === 'superior' ? 'Arterias alveolares superiores (arteria maxilar)' : 'Arteria alveolar inferior (arteria maxilar)']); }
  if (s.kind === 'cartilage' && BONES[b]) { const x = BONES[b]; hy.push(['Tipo', x[0]], ['Referencias', x[1]], ['Articulaciones', x[2]], ['Clínica', x[3]]); }
  if (s.kind === 'cartilage' && s.extra.n) hy.push(['Tipo', 'Cartílago hialino costal'], ['Une', `La ${s.extra.n}.ª costilla al ${s.extra.n <= 7 ? 'esternón (costilla verdadera)' : 'cartílago superior (costilla falsa)'}`]);
  if (s.kind === 'disk' && s.extra.lvl) hy.push(['Nivel', s.extra.lvl], ['Estructura', 'Núcleo pulposo (gelatinoso, restos de la notocorda) rodeado por el anillo fibroso'], ['Clínica', 'La hernia posterolateral comprime la raíz que pasa por debajo: p. ej., L4–L5 → raíz L5; L5–S1 → raíz S1.']);
  if (['brain', 'organ', 'nerve', 'ligament', 'fascia', 'bursa', 'lymph'].includes(s.kind) && !hy.length) { const f = ORGAN_PARTS.find(([w]) => b.includes(w)); if (f) note = f[1]; }
  if (s.kind === 'artery' || s.kind === 'vein') { const f = VESSELS.find(([w]) => b.includes(w)); if (f) note = f[1]; }
  return { hy, note };
}
const info = k => {
  const s = STRUCT[k]; if (!s) return null;
  if (!s.detail) return { ...s, ...(CONTENT[s.base] || {}) };
  const g = STRUCT[s.group] ? { ...STRUCT[s.group], ...(CONTENT[STRUCT[s.group].base] || {}) } : null;
  const { hy, note } = highYield(s);
  return { ...s, hy, note, parent: g, fn: note || g?.fn, irr: g?.irr, inerv: g?.inerv, rel: g?.rel, clin: g?.clin, qx: g?.qx };
};

const I = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeoff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.2 6.2C3.6 8 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.3-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
  focus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><circle cx="12" cy="12" r="3"/></svg>',
  iso: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/></svg>',
  views: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 16 9 5 9-5M3 12l9 5 9-5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  cut: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12h18"/><path d="M7 5h10v14H7z" stroke-dasharray="2 3"/></svg>',
  explode: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M4 4l3 3M20 4l-3 3M4 20l3-3M20 20l-3-3"/></svg>',
  tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 12V4h8l10 10-8 8L3 12Z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17v.5"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5"/></svg>',
  pulse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2-5 4 10 2-5h6"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 1 2-2h13"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4V5Z"/></svg>',
  route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17v.5"/></svg>',
  cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7 15h10"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6"/></svg>',
  offline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/></svg>',
  multi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
  full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  focusm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M3 12h3M18 12h3M12 3v3M12 18v3"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  logo:'<svg viewBox="0 0 40 40" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"><circle cx="20" cy="20" r="18" opacity=".65"/><circle cx="20" cy="10" r="3" fill="currentColor" stroke="none"/><path d="M7 14Q20 20 33 14M11 30L20 22L29 30M20 17V22" stroke="currentColor" stroke-width="2.7"/><path d="M7 22L17 17M33 22L23 17M16 34L20 22L24 34"/></svg>',
};

// ---------------------------------------------------------------- estado
const S = {
  sex: store.get('sex', 'male'), light: store.get('light', false), mode: 'explore', leftTab: 'layers', rightTab: 'ficha',
  selected: null, disease: null, study: 'learn', dFilter: { sys: 'all', sex: 'all', q: '', tag: 'all' }, leftOpen: false, rightOpen: false,
  tour: null, quiz: null, flash: null, oral: null, chats: {}, pop: null, pregWeek: 24,
};
const prog = store.get('prog', {});
const fc = store.get('fc', {});
const saveProg = () => { store.set('prog', prog); store.set('fc', fc); };
function mark(base, ok) { const p = prog[base] || (prog[base] = { s: 0, c: 0, w: 0, t: 0 }); if (ok === true) p.c++; else if (ok === false) p.w++; else p.s++; p.t = Date.now(); saveProg(); }
function mastery(base) {
  const p = prog[base]; const f = fc['s:' + base]; const att = p ? p.c + p.w : 0; const sc = att ? p.c / att : null;
  if ((att >= 2 && sc >= 0.8) || (f && f.iv >= 6)) return 'dom';
  if ((att >= 1 && sc < 0.6) || (f && f.n > 0 && f.due <= Date.now())) return 'rep';
  if (p && (p.s || att)) return 'vis';
  return 'new';
}

// ---------------------------------------------------------------- DOM base
document.body.insertAdjacentHTML('afterbegin', `
<div id="app">
  <header id="topbar">
    <div class="brand">${I.logo}<div><b>CORPUS <em>3D</em></b><small>ATLAS ANATÓMICO · 6.0</small></div></div>
    <div class="seg" role="group" aria-label="Modelo"><button id="sexM" aria-pressed="false">Hombre</button><button id="sexF" aria-pressed="false">Mujer</button></div>
    <nav class="navtabs" aria-label="Secciones"><button data-mode="explore">Explorar</button><button data-mode="disease">Enfermedades</button><button data-mode="study">Estudiar</button><button data-mode="labs">Laboratorio</button><button data-mode="games">Juegos</button></nav>
    <div class="search">${I.search}<input id="q" type="search" placeholder="Buscar en el atlas" autocomplete="off" aria-label="Buscar"><kbd>⌘K</kbd><div class="ac" id="ac" hidden></div></div>
    <button class="offbtn" id="offBtn" title="Guardar el atlas para usarlo sin internet">${I.offline}<span>Sin conexión</span></button>
    <button class="iconbtn" id="themeBtn" title="Tema claro / oscuro" aria-label="Cambiar tema">${I.moon}</button>
    <button class="iconbtn" id="aboutBtn" title="Créditos y ajustes" aria-label="Créditos y ajustes">${I.info}</button>
  </header>
  <main id="main">
    <div id="viewport"><div class="loader" id="loader"><div><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="20" fill="none" stroke="var(--accent)" stroke-width="4" stroke-dasharray="80 50" stroke-linecap="round"/></svg><span id="loadtxt">Preparando el modelo 3D…</span></div></div></div>
    <div id="labels"></div>
    <div id="glStatus" role="alert" hidden>WebGL interrumpido. Esperando a que el navegador recupere el modelo…</div><output id="monitor" hidden></output><div id="status" hidden></div>
    <div id="quizbanner" hidden></div>
    <section class="dock" id="left" aria-label="Panel principal"></section>
    <section class="dock" id="right" aria-label="Detalle" hidden></section>
    <button id="orientation" title="Cambiar orientación"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/></svg><span>Anterior</span>⌄</button>
    <div id="layerbar" role="group" aria-label="Capa visible">
      <button data-peel="0"><i style="background:#e2b18d"></i><span>Piel</span></button>
      <button data-peel="1"><i style="background:#c0574e"></i><span>Músculos</span></button>
      <button data-peel="2"><i style="background:#ebe3d0"></i><span>Huesos</span></button>
      <button data-peel="2.85"><i style="background:#e89aa2"></i><span>Órganos</span></button>
    </div>
    <div id="regionchip" hidden></div>
    <div id="multibar" hidden></div>
    <button id="exitfocus" hidden aria-label="Salir del modo concentración">Salir del modo concentración</button>
    <div id="hint" hidden>Toca cualquier parte del cuerpo para ver su ficha</div>
    <div id="zoomRail"></div><div id="tools" role="toolbar" aria-label="Herramientas 3D">
      <button class="iconbtn" data-t="catalog" title="Regiones del cuerpo (R)" aria-label="Regiones del cuerpo">${I.grid}</button>
      <button class="iconbtn" data-t="panel" title="Capas y estructuras" aria-label="Capas y estructuras">${I.list}</button>
      <span class="sep"></span>
      <button class="iconbtn" data-t="undo" title="Deshacer (Ctrl+Z)" aria-label="Deshacer">${I.undo}</button>
      <button class="iconbtn" data-t="redo" title="Rehacer (Ctrl+Mayús+Z)" aria-label="Rehacer">${I.redo}</button>
      <button class="iconbtn" data-t="multi" title="Selección múltiple (o Ctrl/⌘ + clic)" aria-label="Selección múltiple" aria-pressed="false">${I.multi}</button>
      <span class="sep"></span>
      <button class="iconbtn" data-t="views" title="Vistas">${I.views}</button>
      <button class="iconbtn" data-t="zin" title="Acercar">${I.plus}</button>
      <button class="iconbtn" data-t="zout" title="Alejar">${I.minus}</button>
      <span class="sep"></span>
      <button class="iconbtn" data-t="cut" title="Planos de corte">${I.cut}</button>
      <button class="iconbtn" data-t="explode" title="Vista explosionada">${I.explode}</button>
      <button class="iconbtn" data-t="labels" title="Etiquetas" aria-pressed="true">${I.tag}</button>
      <span class="sep"></span>
      <button class="iconbtn" data-t="focusmode" title="Modo concentración (F)" aria-label="Modo concentración">${I.focusm}</button>
      <button class="iconbtn" data-t="fullscreen" title="Pantalla completa" aria-label="Pantalla completa">${I.full}</button>
      <button class="iconbtn" data-t="erase" title="Ocultar al tocar" aria-pressed="false">${I.eyeoff}</button>
      <button class="iconbtn" data-t="reset" title="Restablecer escena">${I.home}</button>
    </div>
    <div class="pop" id="pop" hidden></div>
    <div id="toast" hidden></div>
  </main>
  <nav id="mnav" aria-label="Navegación">
    <button data-m="layers">${I.layers}<span>Capas</span></button>
    <button data-m="list">${I.list}<span>Estructuras</span></button>
    <button data-m="disease">${I.pulse}<span>Enfermedades</span></button>
    <button data-m="study">${I.book}<span>Estudiar</span></button>
    <button data-m="labs">${I.flask}<span>Lab</span></button><button data-m="games">${I.trophy}<span>Juegos</span></button>
  </nav>
</div>`);

const isMobile = () => window.matchMedia('(max-width: 980px)').matches;
if (isMobile()) S.leftOpen = false;

// ---------------------------------------------------------------- visor
const viewerOpts = {
  meta: k => { const s = STRUCT[k]; return s && { sys: s.sys, layer: s.layer, col: s.col, op: s.op, name: shortName(s), group: s.group, zo: s.zo, kind: s.kind, en: s.en }; },
  orientation:route=>{const text=$('#orientation span');if(text)text.textContent=route},
  onContext:state=>{
    const el=$('#glStatus');el.hidden=state!=='lost';
    if(el.hidden)toast('Se ha recuperado el modelo 3D');
  },
  onDouble:hit=>{if(!S.quiz&&S.mode!=='games'&&!S.erase)viewer.focus(hit.key,{tight:true,keepDir:true})},
  onContextPick:(hit,e)=>{if(!S.quiz&&S.mode!=='games'){S.rightTab='ficha';select(hit.key,{from:'3d'});}},
  onPick: (hit, e) => onPick(hit, e), accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#17705f',
  light: S.light,
};
// si WebGL no está disponible, el atlas sigue funcionando sin el modelo 3D (fichas, búsqueda, enfermedades, estudio)
let viewer;
try { viewer = new Viewer($('#viewport'), $('#labels'), viewerOpts); }
catch (e) { console.warn('WebGL no disponible', e); viewer = new NullViewer(STRUCT, viewerOpts, String(e && e.message || e)); }
window.atlas = { viewer, S, STRUCT, studyUniverse: () => studyUniverse(), select: (k, o) => select(k, o) };
for (const sy of SYSTEMS) viewer.state.sysOn[sy.id] = !['art', 'emb'].includes(sy.id);
viewer.state.peel = 1;
viewer.labelMode=store.get('labelMode','essential');
viewer.setLabels(!['exam','off'].includes(viewer.labelMode));
$('#labels').addEventListener('click', e => { const b = e.target.closest('.lab'); if (b) select(b.dataset.k, { from: 'label' }); });

// Modelos: incrustados en el HTML (versión de un solo archivo) o, en la versión web (GitHub Pages / PWA), archivos binarios
// aparte que se descargan en paralelo nada más abrir la página y quedan en la caché del service worker (sin base64: menos memoria y carga más rápida)
const PACKS_URL=window.__ATLAS_PACKS;
import {readPack} from './core/packs.js';
let controller;
let loadToken = 0;
async function loadModel(sex) {
  if (viewer.isNull) { S.sex = sex; store.set('sex', sex); $('#sexM').setAttribute('aria-pressed', sex === 'male'); $('#sexF').setAttribute('aria-pressed', sex === 'female'); $('#loader').hidden = true; viewer.showNotice($('#viewport')); afterLoad(false); return; }
  controller?.abort();controller=new AbortController();
  const signal=controller.signal,GLB=k=>readPack(k,signal);
  const started=performance.now();viewer.loadTimes={};viewer.cancelLoad(); status('Preparando modelo…');
  const tok = ++loadToken; S.sex = sex; store.set('sex', sex);
  $('#sexM').setAttribute('aria-pressed', sex === 'male'); $('#sexF').setAttribute('aria-pressed', sex === 'female');
  $('#loader').hidden = false; $('#loadtxt').textContent = `Cargando modelo ${sex === 'male' ? 'masculino' : 'femenino'}…`;
  await new Promise(r => setTimeout(r, 30));
  try {
    if(signal.aborted)return; await viewer.load(sex,'lite',await GLB(sex+'-lite'),signal);
    if (tok !== loadToken) return;
    afterLoad(true);viewer.loadTimes.interactivo=performance.now()-started;
    $('#loader').hidden = true;
    if (!S.light) {
      status('Cargando detalle completo…');
      await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1200 }));
      if (tok !== loadToken) return;
      await viewer.load(sex,'full',await GLB(sex+'-full'),signal);
      if (tok !== loadToken) return;
      afterLoad(false);
      if (store.get('detail', true)) {
        status(`Cargando ≈${DCOUNT} piezas anatómicas detalladas…`);
        await new Promise(r => setTimeout(r, 60));
        if (tok !== loadToken) return;
        const fem = sex === 'female';
        SKG = null; const xf = fem ? femaleXf : fitSkin;
        const [dM, zM] = await Promise.all([GLB('detail-male'), GLB('z-male')]); if (tok !== loadToken) return;
        const okD = await viewer.loadDetail([{ b64: dM, xf, skip: k => fem && maleOnly(k) }, { b64: zM, xf, skip: k => fem && maleOnly(k) }], g => GROUP_KEEP.has(g),
          n => status(`Cargando piezas anatómicas detalladas… ${Math.min(99, Math.round(n / DCOUNT * 100))} %`));
        if (!okD || tok !== loadToken) return;
        linkProcedural(); viewer.applyAll();
        afterLoad(false);
      }
    }
    viewer.loadTimes.total=performance.now()-started;status(''); window.__atlasLoaded=true; window.dispatchEvent(new Event('atlas-loaded'));
  } catch(e) {
    if(signal.aborted||tok!==loadToken)return;
    console.warn('Carga interrumpida',e);status('Carga incompleta'); $('#loader').hidden=false;
    const btn=document.createElement('button');btn.className='btn pri';btn.textContent='Reintentar';btn.id='retryPack';btn.onclick=()=>loadModel(sex);
    $('#loadtxt').replaceChildren('No se pudo cargar el modelo. ',btn);
  }
}
let firstLoad = true;
function afterLoad(lite) {
  REG=null;
  if (S.selected && !viewer.S.has(S.selected)) S.selected = null;
  viewer.select(S.selected);
  if (S.disease) applyDisease(S.disease, false);
  if (firstLoad) { firstLoad = false; viewer.view('anterior'); }
  refreshLabels(); renderLeft(); if (S.rightOpen) renderRight();
}
function status(t) { const el = $('#status'); el.textContent = t; el.hidden = !t; }
let toastT; function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 2600); }

function refreshLabels() {
  const st = viewer.state; let keys = [];
  if (st.isolate) keys = [...st.isolate];
  else if (st.highlight) keys = [...st.highlight.keys].filter(k => viewer.S.get(k)?.vis).sort((a, b) => viewer.S.get(b).radius - viewer.S.get(a).radius).slice(0, 8);
  else {
    const vis = [...viewer.S.values()].filter(s => s.vis && s.op >= 0.5 && s.key !== 'skin' && !s.key.startsWith('preg_amnion'));
    const sys=st.peel<.5?'teg':st.peel<1.6?'mus':st.peel<2.5?'esq':null;
    const rank=s=>Number(s.sys===sys)*10+Number(/deltoid|pectoralis major|biceps brachii|sartorius|tibialis anterior|rectus abdominis|frontalis|trapezius|gluteus maximus|gastrocnemius/i.test(STRUCT[s.key]?.en))*2+s.radius;
    vis.sort((a,b)=>rank(b)-rank(a));
    keys = vis.map(s => s.key);
  }
  if (S.selected) keys = [S.selected, ...keys.filter(k => k !== S.selected)];
  viewer.setLabelKeys(keys.slice(0, 300));
}
const apply = (fn) => { pushHist(); fn(); refreshLabels(); };

// ---------------------------------------------------------------- selección
function onPick(hit, e) {
  if (games.onPick(hit)) return;
  if(S.erase&&hit&&!S.quiz){apply(()=>viewer.setHidden(hit.key,true));return}
  const question=S.quiz?.cur;
  if(question&&!question.done&&S.mode==='study'){
    if(question.type==='point'){
      if(question.dissect&&hit&&hit.key!==question.ans){viewer.setHidden(hit.key,true);return}
      answerPoint(hit?.key);
    }
    return;
  }
  if (hit && (S.multiMode || e?.ctrlKey || e?.metaKey || e?.shiftKey)) { toggleMulti(hit.key); return; }

  if (!hit) { if (S.selected && !isMobile()) { /* conservar */ } return; }
  select(hit.key, { from: '3d' });
}
function reveal(key) {
  const s = viewer.S.get(key); if (!s) return;
  const st = viewer.state;
  if (st.sysOn[s.sys] === false) viewer.setSystem(s.sys, true);
  st.hidden.delete(key);for(const member of viewer.members(key))st.hidden.delete(member);
  if (st.isolate && !st.isolate.has(key)) st.isolate = null;
  const want = s.layer >= 3 ? Math.max(st.peel, 2.8) : s.layer;
  if (s.layer < 3 ? st.peel > s.layer + 0.4 || st.peel < s.layer - 0.01 : st.peel < 2.6) viewer.setPeel(want);
  else viewer.applyAll();
  renderLeftIfLayers();
}
function select(key, o = {}) {
  if (!key || !STRUCT[key]) return;
  hideHint();
  S.selected = key; viewer.select(key); mark(STRUCT[key].base);
  { const h = store.get('hist', []); if (h[0]?.k !== key) { h.unshift({ k: key, t: Date.now() }); store.set('hist', h.slice(0, 150)); } }
  if (o.from === 'list' || o.from === 'search' || o.from === 'study') { reveal(key); viewer.spotlight(key); viewer.focus(key); }
  else viewer.spotlight(null);
  if (S.mode !== 'study' || o.from === '3d' || o.from === 'list' || o.from === 'search') { S.rightTab = S.rightTab === 'ia' ? 'ia' : S.rightTab; openRight('struct'); }
  refreshLabels(); highlightList();
}
function deselect() { S.selected = null; viewer.select(null); viewer.spotlight(null); refreshLabels(); highlightList(); closeRight(); }

// ---------------------------------------------------------------- top bar
$('#sexM').onclick = () => S.sex !== 'male' && switchSex('male');
$('#sexF').onclick = () => S.sex !== 'female' && switchSex('female');
function switchSex(sex) { if (S.disease && DIS[S.disease].sex && DIS[S.disease].sex !== sex) { S.disease = null; viewer.showDisease(null); } viewer.state.pregnancy.on = false; firstLoad = true; viewer.state.spot = null; loadModel(sex); toast(sex === 'male' ? 'Modelo masculino' : 'Modelo femenino'); }
$$('.navtabs button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
$('#themeBtn').onclick = () => {
  const r = document.documentElement; const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  r.dataset.theme = dark ? 'light' : 'dark'; store.set('theme', r.dataset.theme); viewer.opts.accent = getComputedStyle(r).getPropertyValue('--accent').trim(); viewer.dirty();
};
// tema oscuro por defecto (el claro es opcional y se recuerda)
{ const t = store.get('theme', 'dark'); document.documentElement.dataset.theme = t; viewer.opts.accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || viewer.opts.accent; }
$('#aboutBtn').onclick = () => openRight('about');
$$('#mnav button').forEach(b => b.onclick = () => {
  const m = b.dataset.m; const active = b.getAttribute('aria-current') === 'page' && S.leftOpen;
  if (m === 'ia') { closeLeft(); S.rightTab = 'ia'; openRight(S.disease ? 'disease' : S.selected ? 'struct' : 'iaonly'); return; }
  if (active) { closeLeft(); return; }
  closeRight(true);
  const nm = (m === 'layers' || m === 'list') ? 'explore' : m;
  if (nm === 'explore') S.leftTab = m === 'layers' ? 'layers' : 'list';
  leaveMode(nm); S.mode = nm;
  S.leftOpen = true; renderLeft();
});
function updateNav() {
  $$('.navtabs button').forEach(b => b.setAttribute('aria-current', b.dataset.mode === S.mode ? 'page' : 'false'));
  $$('#mnav button').forEach(b => { const m = b.dataset.m; const on = S.leftOpen && ((m === 'layers' && S.mode === 'explore' && S.leftTab === 'layers') || (m === 'list' && S.mode === 'explore' && S.leftTab === 'list') || m === S.mode); b.setAttribute('aria-current', on ? 'page' : 'false'); });
}
function setMode(m) {
  if (S.mode === m && isMobile() && S.leftOpen) { closeLeft(); return; }
  leaveMode(m); S.mode = m; S.leftOpen = true;
  closeRight();renderLeft();
}
function leaveMode(m) {
  if (m !== 'games') games.stop();
  if (m !== 'labs') labs.stop();
  if (m !== 'study') endStudyVisuals();
  if (m !== 'disease' && S.disease) { S.disease = null; viewer.showDisease(null); refreshLabels(); if (S.rightOpen && S.rightKind === 'disease') closeRight(); }
}
function closeLeft() { S.leftOpen = false; $('#left').hidden = true; updateNav(); }

// ---------------------------------------------------------------- búsqueda
const q = $('#q'), ac = $('#ac'); let acSel = 0, acItems = [];
q.addEventListener('input', () => doSearch(q.value));
q.addEventListener('focus', () => q.value && doSearch(q.value));
q.addEventListener('keydown', e => {
  if (ac.hidden) return;
  if (e.key === 'ArrowDown') { acSel = Math.min(acItems.length - 1, acSel + 1); paintAc(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { acSel = Math.max(0, acSel - 1); paintAc(); e.preventDefault(); }
  else if (e.key === 'Enter') { acItems[acSel]?.go(); e.preventDefault(); }
  else if (e.key === 'Escape') { ac.hidden = true; }
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('.search')) ac.hidden = true; if (!e.target.closest('#pop') && !e.target.closest('#tools')) closePop(); });
function doSearch(txt) {
  const t = norm(txt).trim(); acItems = []; acSel = 0;
  if (t.length < 2) { ac.hidden = true; return; }
  const terms = t.split(/\s+/);
  const sc = (fields) => { let best = 0; for (const f of fields) { const n = norm(f); if (terms.every(x => n.includes(x))) best = Math.max(best, n.startsWith(t) ? 3 : n.includes(' ' + terms[0]) ? 2 : 1); } return best; };
  const st = [];
  for (const [k, vs] of viewer.S) {
    const s = STRUCT[k]; if (!s) continue;
    const n = vs.replaced ? (viewer.members?.(k) || []).length : 1; if (vs.replaced && n < 2) continue;
    let v = sc([s.es, s.la, s.en, ...(s.syn || [])]);
    if (!v) { const extra = [SYS[s.sys]?.name, regionNames(k), s.side === 'l' ? 'izquierdo izquierda' : s.side === 'r' ? 'derecho derecha' : '', funcText(k)].join(' '); if (terms.every(x => norm(extra + ' ' + s.es).includes(x))) v = 0.4; }
    if (v) st.push({ v: v + (vs.replaced ? 0.5 : 0), k, s, n: vs.replaced ? n : 0, why: v === 0.4 ? 'coincide por región, sistema, lado o función' : (s.syn && !sc([s.es, s.la, s.en]) ? 'sinónimo: ' + s.syn.join(', ') : '') });
  }
  st.sort((a, b) => b.v - a.v || a.s.es.length - b.s.es.length);
  if (st.length > 8 && st[0].v <= 0.4) { const more = st.length; acItems.push({ html: `<small>${more} estructuras coinciden; mostrando las 8 primeras</small>`, go: () => { }, g: 'Estructuras' }); }
  const ds = [];
  for (const d of DISEASES) { const v = sc([d.n, d.en, d.id]) * 2 || (sc([d.sym || '', d.sig]) ? 0.5 : 0); if (v) ds.push({ v, d }); }
  ds.sort((a, b) => b.v - a.v);
  acItems = [...st.slice(0, 8).map(x => ({ html: `${esc(x.s.es)}<small><span class="latin">${esc(x.s.la || x.s.en)}</span> · ${esc(SYS[x.s.sys].name)}${x.n ? ` · conjunto de ${x.n} piezas` : ''}${x.why ? ` · ${esc(x.why)}` : ''}</small>`, go: () => { ac.hidden = true; q.value = ''; q.blur(); if (isMobile()) closeLeft(); select(x.k, { from: 'search' }); }, g: 'Estructuras' })),
    ...ds.slice(0, 6).map(x => ({ html: `${esc(x.d.n)}<small>${esc(SYS[x.d.sys].name)}${x.v < 1 ? ' · coincide por síntomas' : ''}</small>`, go: () => { ac.hidden = true; q.value = ''; q.blur(); openDisease(x.d.id); }, g: 'Enfermedades' }))];
  paintAc();
}
function paintAc() {
  if (!acItems.length) { ac.innerHTML = '<div class="grp muted" style="padding:10px">Sin resultados</div>'; ac.hidden = false; return; }
  let g = ''; ac.innerHTML = acItems.map((it, i) => { const head = it.g !== g ? `<div class="grp eyebrow">${it.g}</div>` : ''; g = it.g; return head + `<button class="${i === acSel ? 'on' : ''}" data-i="${i}">${it.html}</button>`; }).join('');
  ac.hidden = false; $$('button', ac).forEach(b => b.onclick = () => acItems[+b.dataset.i].go());
}

// ---------------------------------------------------------------- herramientas
$$('#tools .iconbtn').forEach(b => b.onclick = () => {
  const t = b.dataset.t;
  if(t==='erase'){S.erase=!S.erase;b.setAttribute('aria-pressed',S.erase);toast(S.erase?'Toca una pieza para ocultarla':'Selección activa');return}
  if (t === 'catalog') { openCatalog(); return; }
  if (t === 'undo') { undo(); return; } if (t === 'redo') { redo(); return; }
  if (t === 'multi') { S.multiMode = !S.multiMode; b.setAttribute('aria-pressed', S.multiMode); toast(S.multiMode ? 'Selección múltiple: toca varias estructuras' : 'Selección simple'); renderMulti(); return; }
  if (t === 'fullscreen') { toggleFullscreen(); return; }
  if (t === 'focusmode') { setFocusMode(true); return; }
  if (t === 'panel') { if (S.leftOpen && !$('#left').hidden) closeLeft(); else { S.mode = 'explore'; S.leftOpen = true; renderLeft(); } updateNav?.(); return; }
  if (t === 'zin') viewer.zoom(0.75); else if (t === 'zout') viewer.zoom(1.33);
  else if (t === 'reset') { pushHist(); resetAll(); }
  else if(t==='labels'){
    if(viewer.exam)return toast('Etiquetas bloqueadas durante el examen');
    togglePop('labels');if(S.pop!=='labels')return;
    const p=$('#pop');
    const modes={off:'Sin etiquetas',selected:'Solo selección',essential:'Esenciales',extended:'Ampliadas',exam:'Examen · ocultas'};
    p.innerHTML='<h3>Etiquetas</h3><div class="chips">'+Object.entries(modes).map(([key,name])=>`<button class="chip" data-lab="${key}" aria-pressed="${viewer.labelMode===key}">${name}</button>`).join('')+'</div>';
    $$('[data-lab]',p).forEach(x=>x.onclick=()=>{const mode=x.dataset.lab;viewer.labelMode=mode;store.set('labelMode',mode);viewer.setLabels(!['off','exam'].includes(mode));b.setAttribute('aria-pressed',viewer.state.labels);closePop();refreshLabels()});
  }
  else if (t === 'reset') { }
  else togglePop(t);
});
$('#orientation').onclick=()=>togglePop('views');
for(const b of $$('#tools [title]'))if(!b.hasAttribute('aria-label'))b.setAttribute('aria-label',b.title);
for(const tool of ['zin','zout','fullscreen'])$('#zoomRail').append($('[data-t='+tool+']'));
function closePop() { S.pop = null; $('#pop').hidden = true; }
function togglePop(t) {
  if (S.pop === t) return closePop(); S.pop = t; const p = $('#pop'); p.hidden = false; const st = viewer.state;
  if (t === 'views') {
    p.innerHTML = `<h3>Vistas</h3><div class="chips">${['anterior', 'posterior', 'izquierda', 'derecha', 'superior', 'inferior'].map(v => `<button class="chip" data-v="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div><p class="muted" style="margin:8px 0 0;font-size:12px">Arrastra para rotar · rueda o pellizco para acercar · clic derecho o dos dedos para mover.</p>`;
    const saved = store.get('views', []);
    p.innerHTML += `<h3 style="margin-top:12px">Mis configuraciones</h3><div class="chips" id="svl">${saved.map((v, i) => `<span class="chip"><button class="linkish" data-sv="${i}">${esc(v.name)}</button><button class="linkish" data-del="${i}" aria-label="Borrar ${esc(v.name)}">✕</button></span>`).join('') || '<span class="muted" style="font-size:12px">Aún no has guardado ninguna.</span>'}</div>
      <div class="chatbox"><input id="svname" placeholder="Nombre (p. ej. «Tórax sin costillas»)" maxlength="60"><button class="btn pri" id="svsave">Guardar</button></div>`;
    $$('[data-v]', p).forEach(b => b.onclick = () => viewer.view(b.dataset.v));
    $$('[data-sv]', p).forEach(b => b.onclick = () => { pushHist(); viewer.restoreState(saved[+b.dataset.sv].st); afterStateChange(); });
    $$('[data-del]', p).forEach(b => b.onclick = () => { saved.splice(+b.dataset.del, 1); store.set('views', saved); closePop(); togglePop('views'); });
    $('#svsave', p).onclick = () => { const name = $('#svname', p).value.trim() || `Vista ${saved.length + 1}`; saved.push({ name, st: viewer.captureState(), sex: S.sex, at: Date.now() }); store.set('views', saved.slice(-30)); toast('Configuración guardada'); closePop(); togglePop('views'); };
  } else if (t === 'cut') {
    const c = st.clip;
    p.innerHTML = `<h3>Plano de corte</h3><div class="chips" id="cax">${[['', 'Ninguno'], ['axial', 'Transversal'], ['sagital', 'Sagital'], ['coronal', 'Coronal'], ['oblicuo', 'Oblicuo']].map(([a, n]) => `<button class="chip" data-a="${a}" aria-pressed="${(c.axis || '') === a}">${n}</button>`).join('')}</div>
      <div class="field"><label class="eyebrow" for="cpos">Posición del plano</label><input id="cpos" type="range" min="0" max="1" step="0.005" value="${c.pos}"></div>
      <div id="cobl" ${c.axis === 'oblicuo' ? '' : 'hidden'}><div class="field"><label class="eyebrow" for="caz">Giro horizontal: <span id="cazv">${c.az}°</span></label><input id="caz" type="range" min="-180" max="180" step="1" value="${c.az}"></div>
        <div class="field"><label class="eyebrow" for="cel">Inclinación: <span id="celv">${c.el}°</span></label><input id="cel" type="range" min="-89" max="89" step="1" value="${c.el}"></div></div>
      <label class="row" style="font-size:13px"><input id="cflip" type="checkbox" ${c.flip ? 'checked' : ''}> Invertir el lado visible</label>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Es un <b>recorte visual</b>: oculta lo que queda a un lado del plano y deja ver el interior de las mallas (que son superficies huecas). No es una sección anatómica con tejidos rellenos.</p>`;
    $('#caz', p).oninput = e => { $('#cazv', p).textContent = e.target.value + '°'; viewer.setClipOblique(+e.target.value, null); };
    $('#cel', p).oninput = e => { $('#celv', p).textContent = e.target.value + '°'; viewer.setClipOblique(null, +e.target.value); };
    $$('input[type=range]', p).forEach(r => r.addEventListener('pointerdown', () => pushHist()));
    $$('[data-a]', p).forEach(b => b.onclick = () => { pushHist(); $('#cobl', p).hidden = b.dataset.a !== 'oblicuo'; viewer.setClip(b.dataset.a || null); $$('[data-a]', p).forEach(x => x.setAttribute('aria-pressed', x === b)); $('#tools [data-t=cut]').setAttribute('aria-pressed', !!b.dataset.a); });
    $('#cpos', p).oninput = e => { if (!st.clip.axis) { viewer.setClip('axial'); $$('[data-a]', p).forEach(x => x.setAttribute('aria-pressed', x.dataset.a === 'axial')); $('#tools [data-t=cut]').setAttribute('aria-pressed', true); } viewer.setClip(st.clip.axis, +e.target.value); };
    $('#cflip', p).onchange = e => viewer.setClip(st.clip.axis, null, e.target.checked);
  } else if (t === 'explode') {
    p.innerHTML = `<h3>Vista explosionada</h3><input id="exp" type="range" min="0" max="1" step="0.01" value="${st.explode}" aria-label="Separación"><p class="muted" style="margin:6px 0 0;font-size:12px">Separa las estructuras desde el eje del cuerpo para ver sus relaciones.</p>`;
    $('#exp', p).oninput = e => { viewer.setExplode(+e.target.value); $('#tools [data-t=explode]').setAttribute('aria-pressed', +e.target.value > 0); };
  }
}
function resetAll() {
  S.erase=false;S.multiMode=false;S.multi.clear();renderMulti();viewer.state.spot = null; viewer.resetView(); viewer.setClip(null); viewer.setExplode(0); viewer.state.peel = 1;
  for (const sy of SYSTEMS) viewer.state.sysOn[sy.id] = !['art', 'emb'].includes(sy.id); viewer.state.sysOpacity = {};
  viewer.state.pregnancy.on = false; S.disease = null; viewer.applyAll(); viewer.view('anterior');
  $$('#tools [data-t]').forEach(b => b.dataset.t !== 'labels' && b.setAttribute('aria-pressed', false)); closePop();
  deselect(); renderRegionChip(); refreshLabels(); renderLeft();
}

// ---------------------------------------------------------------- panel izquierdo
function updateInsets() {
  const panel=[$('#right'),$('#left')].find(e=>!e.hidden);
  const bottom=panel&&isMobile()?panel.offsetHeight:0;
  $('#main').style.setProperty('--sheet',bottom+'px');
  $('#main').classList.toggle('sheetOpen',bottom>0);
  if (isMobile()) {$('#main').style.setProperty('--inL','0px');$('#main').style.setProperty('--inR','0px');return viewer.setInsets(0, 0);}
  const vp = $('#viewport').getBoundingClientRect(); const l = $('#left'), r = $('#right');
  const li = l.hidden ? 0 : l.getBoundingClientRect().right - vp.left; const ri = r.hidden ? 0 : vp.right - r.getBoundingClientRect().left;
  $('#main').style.setProperty('--inL',Math.max(0,li)+'px');
  $('#main').style.setProperty('--inR',Math.max(0,ri)+'px');
  viewer.setInsets(Math.max(0, li), Math.max(0, ri));
}
new MutationObserver(() => updateInsets()).observe(document.getElementById('left'), { attributes: true, attributeFilter: ['hidden'] });
new MutationObserver(() => updateInsets()).observe(document.getElementById('right'), { attributes: true, attributeFilter: ['hidden'] });
window.addEventListener('resize', () => updateInsets());
const panelObserver=new ResizeObserver(updateInsets);
for(const el of [$('#left'),$('#right')])panelObserver.observe(el);
function renderLeftIfLayers() { if (S.mode === 'explore' && S.leftTab === 'layers' && S.leftOpen) renderLeft(); }
function renderLeft() {
  const L = $('#left'); updateNav();
  if (!S.leftOpen) { L.hidden = true; return; }
  L.hidden = false; L.classList.toggle('tall', S.mode !== 'explore');
  const grip = '<button class="sheet-grip" aria-label="Expandir panel"></button>';
  if (S.mode === 'explore') {
    L.innerHTML = `${grip}<div class="tabs" role="tablist"><button role="tab" data-tab="layers" aria-selected="${S.leftTab === 'layers'}">Capas y sistemas</button><button role="tab" data-tab="list" aria-selected="${S.leftTab === 'list'}">Estructuras</button><button class="iconbtn close" style="margin:0 0 4px auto;width:30px;height:30px" aria-label="Cerrar panel" id="lclose">${I.x}</button></div><div class="dbody" id="lbody"></div>`;
    $$('[data-tab]', L).forEach(b => b.onclick = () => { S.leftTab = b.dataset.tab; renderLeft(); });
    S.leftTab === 'layers' ? renderLayers($('#lbody')) : renderTree($('#lbody'));
  } else if (S.mode === 'disease') {
    L.innerHTML = `${grip}<div class="dhead"><h2>Enfermedades</h2><span class="muted mono" style="font-size:12px">${DISEASES.length}</span><button class="iconbtn" style="width:30px;height:30px" id="lclose" aria-label="Cerrar">${I.x}</button></div><div class="dbody" id="lbody"></div>`;
    renderDiseaseList($('#lbody'));
  } else if (S.mode === 'labs') {
    L.innerHTML = `${grip}<div class="dhead"><h2>Laboratorio</h2><button class="iconbtn" style="width:30px;height:30px" id="lclose" aria-label="Cerrar">${I.x}</button></div><div class="dbody" id="lbody"></div>`;
    labs.render($('#lbody'));
  } else if (S.mode === 'games') {
    L.innerHTML = `${grip}<div class="dhead"><h2>Juegos</h2><button class="iconbtn" style="width:30px;height:30px" id="lclose" aria-label="Cerrar">${I.x}</button></div><div class="dbody" id="lbody"></div>`;
    games.render($('#lbody'));
  } else {
    L.innerHTML = `${grip}<div class="dhead"><h2>Estudiar</h2><button class="iconbtn" style="width:30px;height:30px" id="lclose" aria-label="Cerrar">${I.x}</button></div><div class="dbody" id="lbody"></div>`;
    renderStudy($('#lbody'));
  }
  $('#lclose', L).onclick = () => isMobile() ? closeLeft() : (closeLeft(), toast('Abre el panel desde la barra superior'));
  $('.sheet-grip', L).onclick = () => L.classList.toggle('tall');
}

function renderLayers(el) {
  const st = viewer.state; const female = S.sex === 'female';
  const groups = {};
  for (const sy of SYSTEMS) { if (sy.female && !female) continue; (groups[sy.group] ||= []).push(sy); }
  const peelLabel = v => { const i = Math.min(3, Math.floor(v + 0.001)); return v < 0.05 ? 'Piel completa' : `Retirando: ${LAYER_NAMES[Math.min(i, 2)].toLowerCase()}${v >= 2.95 ? ' → solo órganos' : ''}`; };
  el.innerHTML = `
    <div class="peel"><div class="row" style="justify-content:space-between"><span class="eyebrow">Pelar capas</span><span class="mono muted" id="peelv" style="font-size:12px">${peelLabel(st.peel)}</span></div>
      <input id="peel" type="range" min="0" max="3" step="0.01" value="${st.peel}" aria-label="Pelar capas: piel, músculo, hueso, órganos">
      <div class="scale"><span>Piel</span><span>Músculo</span><span>Hueso</span><span>Órganos</span></div></div>
    ${Object.entries(groups).map(([g, list]) => `<div class="sysgroup"><div class="eyebrow">${g}</div>${list.map(sy => `
      <div class="sysrow"><input type="checkbox" id="sys-${sy.id}" ${st.sysOn[sy.id] !== false ? 'checked' : ''} aria-label="Mostrar ${sy.name}">
        <label for="sys-${sy.id}"><span class="sw" style="background:${sy.col}"></span><span class="nm">${sy.name}</span></label>
        <input type="range" min="0.05" max="1" step="0.05" value="${st.sysOpacity[sy.id] ?? 1}" data-op="${sy.id}" aria-label="Opacidad de ${sy.name}"></div>`).join('')}</div>`).join('')}
    ${female ? `<div class="preg"><label class="row" style="justify-content:space-between"><span class="eyebrow">Embarazo</span><input type="checkbox" id="pregOn" ${st.pregnancy.on ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent)"></label>
      <div class="row" style="margin-top:4px"><span class="wk mono" id="pregWk">${S.pregWeek}</span><span class="muted">semanas</span><span class="muted mono" id="pregFu" style="margin-left:auto;font-size:12px"></span></div>
      <input type="range" id="pregW" min="6" max="40" step="1" value="${S.pregWeek}" aria-label="Semanas de gestación">
      <p id="pregTxt" style="margin:6px 0 0;font-size:12.5px;color:var(--ink2)">${esc(fetalNote(S.pregWeek))}</p></div>` : `<p class="muted" style="font-size:12.5px;margin-top:12px">Cambia al modelo <b>Mujer</b> para ver el embarazo y el desarrollo fetal.</p>`}
    <div class="actions" style="margin-top:14px"><button class="btn" id="allOn">Mostrar todo</button><button class="btn" id="onlyOrg">Solo vísceras</button><button class="btn" id="skel">Solo esqueleto</button></div>`;
  $('#peel', el).oninput = e => { apply(() => viewer.setPeel(+e.target.value)); $('#peelv', el).textContent = peelLabel(+e.target.value); };
  for (const sy of SYSTEMS) {
    const cb = $('#sys-' + sy.id, el); if (!cb) continue;
    cb.onchange = () => { apply(() => viewer.setSystem(sy.id, cb.checked)); if (sy.id === 'emb') { setPreg(cb.checked); } };
  }
  $$('[data-op]', el).forEach(r => r.oninput = () => apply(() => viewer.setSystemOpacity(r.dataset.op, +r.value)));
  const setAll = (fn) => { for (const sy of SYSTEMS) viewer.state.sysOn[sy.id] = fn(sy.id); apply(() => viewer.applyAll()); renderLayers(el); };
  $('#allOn', el).onclick = () => { viewer.state.peel = 0; setAll(id => id !== 'emb' || viewer.state.pregnancy.on); };
  $('#onlyOrg', el).onclick = () => { viewer.state.peel = 2.85; setAll(id => !['teg', 'mus', 'esq', 'art'].includes(id) && (id !== 'emb' || viewer.state.pregnancy.on)); };
  $('#skel', el).onclick = () => { viewer.state.peel = 2; setAll(id => id === 'esq' || id === 'art'); };
  if (female) {
    const upd = () => { const info = viewer.lastPregInfo; $('#pregFu', el).textContent = viewer.state.pregnancy.on && info ? `altura uterina ≈ ${Math.round(info.fundalCm * 1.0)} cm` : ''; };
    $('#pregOn', el).onchange = e => { setPreg(e.target.checked); renderLayers(el); };
    $('#pregW', el).oninput = e => { S.pregWeek = +e.target.value; $('#pregWk', el).textContent = S.pregWeek; $('#pregTxt', el).textContent = fetalNote(S.pregWeek); if (viewer.state.pregnancy.on) { viewer.setPregnancy(true, S.pregWeek); } else setPreg(true); upd(); };
    upd();
  }
}
function setPreg(on) {
  if (S.sex !== 'female') return;
  viewer.state.sysOn.emb = on; apply(() => viewer.setPregnancy(on, S.pregWeek));
  if (on) { if (viewer.state.peel < 1) viewer.setPeel(1.0); viewer.view('izquierda'); setTimeout(() => viewer.focus('preg_uterus', { keepDir: true }), 700); }
}

function renderTree(el) {
  // sistema → grupo anatómico (p. ej. «Cráneo», «Corazón») → piezas
  const by = {}; let n = 0;
  for (const [k, vs] of viewer.S) {
    const s = STRUCT[k]; if (!s || vs.replaced) continue; n++;
    const grp = s.detail ? s.group : k; const sys = s.sys;
    ((by[sys] ||= {})[grp] ||= []).push(s);
  }
  const itemHTML = s => `<div class="item ${s.key === S.selected ? 'on' : ''}" data-k="${s.key}"><button class="eye ${viewer.state.hidden.has(s.key) ? 'off' : ''}" data-eye="${s.key}" aria-label="Mostrar u ocultar ${esc(s.es)}">${viewer.state.hidden.has(s.key) ? I.eyeoff : I.eye}</button><button class="nm" data-sel="${s.key}">${esc(s.es)}</button></div>`;
  const selS = STRUCT[S.selected];
  el.innerHTML = `<p class="muted" style="font-size:12.5px;margin:0 0 8px">${n} estructuras en el modelo ${S.sex === 'male' ? 'masculino' : 'femenino'}${viewer.detailLoaded ? ' (detalle completo: cada hueso, diente, músculo y parte de órgano)' : ''}. Toca un nombre para centrarlo; el ojo lo oculta.</p><div class="tree">${SYSTEMS.filter(sy => by[sy.id]).map(sy => {
    const groups = by[sy.id]; const total = Object.values(groups).reduce((a, l) => a + l.length, 0);
    const gname = g => STRUCT[g]?.es || VG[g]?.es || g;
    const gs = Object.entries(groups).sort((a, b) => gname(a[0]).localeCompare(gname(b[0]), 'es'));
    return `<details ${selS?.sys === sy.id ? 'open' : ''}><summary><span class="sw" style="background:${sy.col}"></span>${sy.name}<span class="cnt">${total}</span></summary>${gs.map(([g, items]) => {
      if (items.length === 1 && !items[0].detail) return itemHTML(items[0]);
      const open = selS && (selS.group === g || S.selected === g);
      return `<details class="sub" data-g="${g}" data-sys="${sy.id}" ${open ? 'open' : ''}><summary style="padding-left:12px;font-weight:500">${esc(gname(g))}<span class="cnt">${items.length}</span></summary><div class="subl">${open ? items.sort((a, b) => a.es.localeCompare(b.es, 'es')).map(itemHTML).join('') : ''}</div></details>`;
    }).join('')}</details>`;
  }).join('')}</div>`;
  const bind = root => {
    $$('[data-sel]', root).forEach(b => b.onclick = () => { if (isMobile()) closeLeft(); select(b.dataset.sel, { from: 'list' }); });
    $$('[data-eye]', root).forEach(b => b.onclick = () => { const k = b.dataset.eye; const h = !viewer.state.hidden.has(k); apply(() => viewer.setHidden(k, h)); b.classList.toggle('off', h); b.innerHTML = h ? I.eyeoff : I.eye; });
  };
  bind(el);
  $$('details.sub', el).forEach(d => d.addEventListener('toggle', () => {
    const box = $('.subl', d); if (!d.open || box.childElementCount) return;
    const items = (by[d.dataset.sys] || {})[d.dataset.g] || [];
    box.innerHTML = items.sort((a, b) => a.es.localeCompare(b.es, 'es')).map(itemHTML).join(''); bind(box);
  }));
}
function highlightList() { $$('#left .item').forEach(it => it.classList.toggle('on', it.dataset.k === S.selected)); }

// ---------------------------------------------------------------- panel derecho
function openRight(kind) {
  S.rightOpen = true; S.rightKind = kind; if (isMobile()) { S.leftOpen = false; $('#left').hidden = true; updateNav(); }
  renderRight();
}
function closeRight(keepLeft) { S.rightOpen = false; $('#right').hidden = true; if (!keepLeft && isMobile()) { } }
function renderRight() {
  const R = $('#right'); R.hidden = false; R.classList.toggle('tall', S.rightKind === 'about');
  const grip = '<button class="sheet-grip" aria-label="Expandir panel"></button>';
  if (S.rightKind === 'about') { R.innerHTML = grip + aboutHTML(); bindAbout(R); }
  else if (S.rightKind === 'disease' && S.disease) renderDiseaseDetail(R, grip);
  else if (S.rightKind === 'iaonly') {
    R.innerHTML = `${grip}<div class="dhead"><h2>Tutor IA</h2><button class="iconbtn" style="width:30px;height:30px" id="rclose" aria-label="Cerrar">${I.x}</button></div><div class="dbody" id="rbody"></div>`;
    renderChat($('#rbody'), 'general', 'Sin estructura seleccionada. Pregunta sobre cualquier tema de anatomía, cirugía o enfermedades.');
  } else if (S.selected) renderStructCard(R, grip);
  else { R.hidden = true; S.rightOpen = false; return; }
  $('#rclose', R) && ($('#rclose', R).onclick = () => { if (S.rightKind === 'disease') { closeDisease(); } else closeRight(); });
  $('.sheet-grip', R).onclick = () => R.classList.toggle('tall');
}
function renderStructCard(R, grip) {
  const k = S.selected; const d = info(k); const sy = SYS[d.sys]; const st = viewer.state;
  const members=viewer.members(k);const iso=st.isolate&&members.length===st.isolate.size&&members.every(m=>st.isolate.has(m));
  R.innerHTML = `${grip}<div class="dhead" style="align-items:flex-start"><div class="card-head" style="flex:1;min-width:0">
      <span class="eyebrow">${esc(sy.name)}${d.reg ? ' · ' + esc(d.reg) : ''}</span><h2>${esc(d.es)}</h2><div class="latin">${esc(d.la)}</div><div class="en">${esc(d.en)}</div></div>
      <button class="iconbtn" style="width:30px;height:30px" id="rclose" aria-label="Cerrar ficha">${I.x}</button></div>
    <div class="tabs" role="tablist">${[['ficha', 'Ficha'], ['tutor', 'Tutor cirujano'], ['ia', 'Preguntar a la IA']].map(([t, n]) => `<button role="tab" data-rt="${t}" aria-selected="${S.rightTab === t}">${n}</button>`).join('')}</div>
    <div class="dbody" id="rbody"></div>`;
  $$('[data-rt]', R).forEach(b => b.onclick = () => { S.rightTab = b.dataset.rt; renderRight(); });
  const body = $('#rbody', R);
  if (S.rightTab === 'ficha') {
    const m = mastery(d.base);
    body.innerHTML = `
      <div class="chips"><span class="chip"><span class="sw" style="background:${sy.col}"></span>${esc(sy.name)}</span>${(d.also || []).map(a => `<span class="chip"><span class="sw" style="background:${SYS[a].col}"></span>${esc(SYS[a].name)}</span>`).join('')}<span class="chip">${{ dom: 'Dominada', rep: 'Para repasar', vis: 'Vista', new: 'Nueva' }[m]}</span></div>
      <div class="actions">
        <button class="btn pri" id="aFocus">${I.focus}Centrar</button>
        <button class="btn" id="aIso" aria-pressed="${iso}">${I.iso}${iso ? 'Ver todo' : 'Aislar'}</button>
        <button class="btn" id="aHide">${I.eyeoff}Ocultar</button>
        ${viewer.state.spot === k ? `<button class="btn" id="aCtx">Ver en contexto</button>` : `<button class="btn" id="aSpot">Resaltar</button>`}
      </div>
      <div class="row" style="gap:12px;margin-bottom:6px"><label class="eyebrow" for="aOp" style="flex:none">Transparencia</label><input id="aOp" type="range" min="0.1" max="1" step="0.05" value="${st.opacity[k] ?? 1}"><input type="color" id="aCol" value="${st.color[k] || d.col}" aria-label="Color"><button class="btn ghost" id="aColR" title="Restablecer color" style="padding:6px 8px">↺</button></div>
      ${d.detail ? `<div class="chips"><span class="chip">${esc(KIND_ES[d.kind] || 'Pieza')}</span>${d.parent ? `<button class="chip" id="aParent" title="Ver el conjunto">Forma parte de: ${esc(d.parent.es)}</button>` : ''}</div>` : ''}
      ${d.hy?.length ? `<div class="hy">${d.hy.map(([h, t]) => `<div class="hyr"><span>${esc(h)}</span><p>${esc(t)}</p></div>`).join('')}</div>` : ''}
      ${d.detail && d.note ? `<div class="sec"><h4>Dato clave</h4><p>${esc(d.note)}</p></div>` : ''}
      ${d.detail && d.parent ? `<div class="eyebrow" style="margin-top:14px">Del conjunto «${esc(d.parent.es)}»</div>` : ''}
      ${[['Función', d.detail ? d.parent?.fn : d.fn], ['Irrigación', d.irr], ['Inervación', d.inerv], ['Relaciones', d.rel], ['Correlación clínica', d.clin]].filter(x => x[1] && x[1] !== '—').map(([h, t]) => `<div class="sec"><h4>${h}</h4><p>${esc(t)}</p></div>`).join('')}
      ${fichaHTML(k, d)}
      ${relatedDiseases(k)}`;
    bindFicha(k, d, body);
    const other=partner(k,STRUCT,viewer);
    const actions=$('.actions',body);
    if(other) {
      const pair=document.createElement('button');pair.className='btn';pair.textContent='Ambos lados';
      pair.onclick=()=>{pushHist();S.multi=new Set([k,other].flatMap(id=>viewer.members(id)));viewer.setMulti([...S.multi]);renderMulti();closeRight()};
      actions.append(pair);
    }
    const exam=document.createElement('button');exam.className='btn';exam.textContent='Evaluarme';
    exam.onclick=()=>{S.study='quiz';setMode('study');startQuiz({type:'mixed',n:5,scope:sy.id,nolabels:true})};actions.append(exam);
    $('#aFocus', body).onclick = () => { reveal(k); viewer.focus(k); };
    $('#aParent', body) && ($('#aParent', body).onclick = () => { const keys = viewer.groups?.get(d.group) || []; apply(() => viewer.isolate(keys)); viewer.focusKeys(keys); toast(`Aislado: ${d.parent.es} (${keys.length} piezas)`); });
    $('#aIso', body).onclick = () => { apply(() => viewer.isolate(iso ? null : members)); if (!iso) viewer.focus(k); renderRight(); };
    $('#aCtx', body) && ($('#aCtx', body).onclick = () => { apply(() => viewer.spotlight(null)); renderRight(); });
    $('#aSpot', body) && ($('#aSpot', body).onclick = () => { reveal(k); apply(() => viewer.spotlight(k)); renderRight(); });
    $('#aHide', body).onclick = () => { apply(()=>{for(const m of members)viewer.state.hidden.add(m);viewer.applyAll()}); toast('Oculta. Recupérala en Estructuras o con Restablecer.'); };
    $('#aOp', body).oninput = e => apply(()=>{for(const m of members)if(+e.target.value>=1)delete st.opacity[m];else st.opacity[m]=+e.target.value;viewer.applyAll()});
    $('#aCol', body).oninput = e => viewer.setColor(k, e.target.value);
    $('#aColR', body).onclick = () => { viewer.setColor(k, null); $('#aCol', body).value = d.col; };
    $$('[data-dis]', body).forEach(b => b.onclick = () => openDisease(b.dataset.dis));
  } else if (S.rightTab === 'tutor') {
    const t = d.qx || {};
    body.innerHTML = `<div class="qx"><p class="intro">Como cirujano docente: piensa primero en <b>dónde está</b> (referencias palpables), <b>qué la rodea</b> (lo que puedes lesionar) y <b>cómo llegas</b> a ella.</p>
      ${[['Anatomía quirúrgica', t.ana], ['Referencias anatómicas', t.ref], ['Abordajes', t.abord], ['Relaciones peligrosas', t.peligro], ['Variantes anatómicas', t.var], ['Errores comunes', t.err]].filter(x => x[1] && x[1] !== '—').map(([h, x]) => `<div class="sec"><h4>${h}</h4><p>${esc(x)}</p></div>`).join('') || '<p class="muted">Sin notas quirúrgicas específicas.</p>'}
      <div class="actions" style="margin-top:16px"><button class="btn pri" id="oralHere">${I.mic}Examen oral sobre esta estructura</button><button class="btn" id="fcHere">${I.cards}Añadir a flashcards</button></div></div>`;
    $('#oralHere', body).onclick = () => { S.mode = 'study'; S.study = 'oral'; startOral(k); S.leftOpen = true; renderLeft(); };
    $('#fcHere', body).onclick = () => { const id = 's:' + d.base; if (!fc[id]) { fc[id] = { ef: 2.5, iv: 0, due: Date.now(), n: 0 }; saveProg(); } toast('Añadida a tus flashcards'); };
  } else renderChat(body, 'st:' + k, `Contexto: ${d.es}. Pregunta lo que quieras: anatomía, abordajes, clínica…`);
}
// ---------- ficha universitaria: cada campo con su origen; lo que no existe se marca como pendiente, nunca se inventa ----------
const PEND = '<span class="pend">Pendiente de revisión</span>';
function hyGet(d, label) { const r = (d.hy || []).find(([h]) => h === label); return r ? r[1] : null; }
function regionNames(k) { if (!REG) return ''; return REGION_DEF.filter(([id]) => id !== 'todo' && REG.R[id]?.has(k)).map(r => r[1]).join(', '); }
function funcText(k) { const t = STRUCT[k]; if (!t) return ''; if (t.detail) { const d = highYield(t); return (d.hy.find(([h]) => h === 'Acción') || [])[1] || ''; } return (CONTENT[t.base] || {}).fn || ''; }
function provenance(k) {
  const t = STRUCT[k]; const fem = S.sex === 'female';
  if (!t) return '';
  if (viewer.S.get(k)?.procedural || k.startsWith('p_') || k.startsWith('preg_')) return 'Geometría <b>esquemática</b> generada por el atlas (aproximación educativa, no modelo anatómico de referencia).';
  if (t.src === 'bp3d') return `Modelo de referencia <b>BodyParts3D</b> (DBCLS, CC BY 4.0), identificador FMA ${esc(k.replace('fma', ''))}. Resolución según la malla disponible.${fem ? ' En el modelo femenino es una <b>adaptación geométrica</b> del modelo masculino (no es anatomía femenina original).' : ''}`;
  if (t.src === 'z') return `Modelo de referencia <b>Z-Anatomy</b> (CC BY-SA 4.0), alineado con el esqueleto del atlas y simplificado.${fem ? ' En el modelo femenino es una <b>adaptación geométrica</b> del modelo masculino.' : ''}`;
  return `Modelo base <b>open-anatomy-3d</b> (BodyParts3D, HRA y MakeHuman; CC BY 4.0 / CC0).${fem && /uterus|ovar|vagin|breast|mama|tuba|preg/i.test(k) ? ' Órgano femenino de <b>HRA 3D Reference Organs</b> (HuBMAP).' : ''}`;
}
function stableId(k) { const t = STRUCT[k]; if (t?.src === 'bp3d') return 'FMA:' + k.replace('fma', ''); if (t?.src === 'z') return 'Z-Anatomy:' + k.replace(/^z_/, ''); return 'atlas:' + k; }
function fichaHTML(k, d) {
  const own = !d.detail; const c = CONTENT[d.base] || {};
  const rows = [
    ['Nombre en español', d.es], ['Nombre en latín', d.la ? d.la + (d.laSrc === 'z' && d.src === 'bp3d' ? ' (Terminologia Anatomica vía Z-Anatomy)' : '') : null], ['Nombre en inglés', d.en],
    ['Sinónimos', d.syn?.join(', ') || null], ['Identificador estable', stableId(k)], ['Sistema', SYS[d.sys]?.name], ['Región', regionNames(k) || d.reg || null],
    ['Lateralidad', d.side === 'l' ? 'Izquierda' : d.side === 'r' ? 'Derecha' : null],
    ['Definición', own ? c.def || null : null], ['Función', hyGet(d, 'Acción') || (own ? d.fn : null)],
    ['Origen', hyGet(d, 'Origen')], ['Inserción', hyGet(d, 'Inserción')],
    ['Irrigación arterial', hyGet(d, 'Irrigación') || (own ? d.irr : null)], ['Drenaje venoso', own ? c.ven || null : null], ['Drenaje linfático', own ? c.lin || null : null],
    ['Inervación', hyGet(d, 'Inervación') || (own ? d.inerv : null)], ['Relaciones', own ? d.rel : null], ['Correlación clínica', hyGet(d, 'Clínica') || (own ? d.clin : null)],
    ['Variaciones anatómicas', own ? d.qx?.var || null : null],
  ];
  const kindLabel = d.kind === 'muscle' ? ['Origen', 'Inserción'] : [];
  const shown = rows.filter(([h, v]) => v || !['Origen', 'Inserción'].includes(h) || kindLabel.includes(h));
  const pend = shown.filter(([, v]) => !v || v === '—').length;
  return `<details class="ficha" ${store.get('fichaOpen', false) ? 'open' : ''}><summary><span>Ficha universitaria</span><small>${shown.length - pend}/${shown.length} campos con contenido</small></summary>
    <div class="hy">${shown.map(([h, v]) => `<div class="hyr"><span>${esc(h)}</span><p>${v && v !== '—' ? esc(v) : PEND}</p></div>`).join('')}</div>
    <div class="sec"><h4>Procedencia del modelo</h4><p>${provenance(k)}</p></div>
    ${d.review ? `<div class="disclaimer">${I.warn}<span><b>Lateralidad en revisión.</b> ${esc(d.review)}</span></div>` : ''}
    <div class="sec"><h4>Estado de revisión científica</h4><p>${d.detail && d.hy?.length ? 'Datos de alto rendimiento redactados con textos de referencia (Moore, Gray, Netter, Terminologia Anatomica). ' : own && d.fn ? 'Contenido redactado con fuentes académicas generales del atlas. ' : ''}Sin validación por profesionales: <b>pendiente de revisión</b>.${d.detail && !d.hy?.length ? ' Esta pieza aún no tiene datos específicos; los campos marcados están pendientes.' : ''}</p></div>
    <div class="sec"><h4>Bibliografía</h4><p>${d.detail && d.hy?.length ? 'Moore KL et al. <i>Anatomía con orientación clínica</i>; Drake RL et al. <i>Gray. Anatomía para estudiantes</i>; Netter FH. <i>Atlas de anatomía humana</i>; FIPAT. <i>Terminologia Anatomica</i>, 2.ª ed. (2019).' : 'Fuentes generales indicadas en «Acerca del atlas». Referencias específicas: pendiente de revisión.'}</p></div>
  </details>
  <div class="sec nb"><h4>Mi cuaderno</h4>
    <div class="actions"><button class="btn" id="nbFav" aria-pressed="${isFav(d.base)}">${isFav(d.base) ? '★ En favoritos' : '☆ Favorito'}</button><button class="btn" id="nbList">+ Lista</button><button class="btn" id="nbShot">Captura</button><button class="btn" id="nbFc">+ Flashcard</button></div>
    <textarea id="nbNote" placeholder="Escribe aquí tus apuntes sobre esta estructura (se guardan en este navegador)">${esc(notes()[d.base] || '')}</textarea></div>`;
}
const notes = () => store.get('notes', {});
const isFav = b => store.get('favs', []).includes(b);
function bindFicha(k, d, body) {
  const det = $('details.ficha', body); det && det.addEventListener('toggle', () => store.set('fichaOpen', det.open));
  $('#nbNote', body).oninput = e => { const n = notes(); if (e.target.value.trim()) n[d.base] = e.target.value; else delete n[d.base]; store.set('notes', n); };
  $('#nbFav', body).onclick = () => { const f = store.get('favs', []); const i = f.indexOf(d.base); i >= 0 ? f.splice(i, 1) : f.push(d.base); store.set('favs', f); renderRight(); };
  $('#nbFc', body).onclick = () => { const id = 's:' + d.base; if (!fc[id]) { fc[id] = { ef: 2.5, iv: 0, due: Date.now(), n: 0 }; saveProg(); } toast('Añadida a tus flashcards'); };
  $('#nbShot', body).onclick = () => captureShot(k);
  $('#nbList', body).onclick = () => {
    const L = store.get('lists', {}); const names = Object.keys(L);
    const name = prompt(`Añadir «${d.es}» a una lista.\nEscribe el nombre de una lista${names.length ? ' (existentes: ' + names.join(', ') + ')' : ''}:`, names[0] || 'Repaso');
    if (!name) return; const nm = name.trim().slice(0, 60); if (!nm||Object.prototype.hasOwnProperty.call(Object.prototype,nm))return toast('Elige otro nombre'); (L[nm] ||= []); if (!L[nm].includes(d.base)) L[nm].push(d.base); store.set('lists', L); toast(`Añadida a «${nm}»`);
  };
}
async function captureShot(k) {
  if (viewer.isNull) return toast('Las capturas necesitan el modelo 3D');
  viewer.renderer.render(viewer.scene, viewer.camera); const src = viewer.renderer.domElement;
  const cv = document.createElement('canvas'); const sc = Math.min(1, 1280 / src.width); cv.width = Math.round(src.width * sc); cv.height = Math.round(src.height * sc);
  const g = cv.getContext('2d'); g.fillStyle = getComputedStyle(document.body).backgroundColor || '#000'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(src, 0, 0, cv.width, cv.height);
  const id = 'c' + Date.now(); await shotPut({ id, img: cv.toDataURL('image/jpeg', 0.85), title: STRUCT[k]?.es || 'Vista del atlas', key: k || '', at: Date.now() });
  toast('Captura guardada en tu Cuaderno'); annotateShot(id);
}
// anotación sobre la captura: trazos a mano alzada y texto, guardados en la propia imagen
async function annotateShot(id) {
  const s = (await shotsAll()).find(x => x.id === id); if (!s) return;
  const ov = document.createElement('div'); ov.id = 'annot'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Anotar captura');
  ov.innerHTML = `<div class="an-bar"><b>${esc(s.title)}</b><span class="muted">Dibuja sobre la imagen · toca «Texto» y luego un punto para escribir</span><div class="actions" style="margin:0"><input type="color" id="anCol" value="#ffcc00" aria-label="Color"><button class="btn" id="anTxt">Texto</button><button class="btn" id="anClr">Borrar trazos</button><button class="btn" id="anCancel">Cancelar</button><button class="btn pri" id="anSave">Guardar</button></div></div><canvas id="anCv"></canvas>`;
  document.body.appendChild(ov);
  const cv = $('#anCv', ov); const g = cv.getContext('2d'); const img = new Image();
  await new Promise(r => { img.onload = r; img.src = s.img; });
  cv.width = img.width; cv.height = img.height; const redraw = () => g.drawImage(img, 0, 0); redraw();
  let drawing = false, textMode = false; const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.onpointerdown = e => { const [x, y] = pt(e); g.strokeStyle = g.fillStyle = $('#anCol', ov).value; g.lineWidth = Math.max(3, cv.width / 300); g.lineCap = 'round';
    if (textMode) { const t = prompt('Texto de la anotación:'); if (t) { g.font = `600 ${Math.round(cv.width / 40)}px system-ui`; g.fillText(t.slice(0, 80), x, y); } textMode = false; return; }
    drawing = true; g.beginPath(); g.moveTo(x, y); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (!drawing) return; const [x, y] = pt(e); g.lineTo(x, y); g.stroke(); };
  cv.onpointerup = () => { drawing = false; };
  $('#anTxt', ov).onclick = () => { textMode = true; toast('Toca donde quieras escribir'); };
  $('#anClr', ov).onclick = redraw;
  const close = () => { ov.hidden = true; ov.innerHTML = ''; };
  $('#anCancel', ov).onclick = close;
  $('#anSave', ov).onclick = async () => { await shotPut({ ...s, img: cv.toDataURL('image/jpeg', 0.85) }); close(); toast('Anotación guardada'); if (S.mode === 'study' && S.study === 'notes') renderLeft(); };
}
function relatedDiseases(k) {
  if (STRUCT[k].detail && STRUCT[k].group) k = STRUCT[k].group;
  const base = STRUCT[k]?.base || k; const list = DISEASES.filter(d => (d.organs || []).some(o => o === k || o === base || STRUCT[o]?.base === base));
  if (!list.length) return '';
  return `<div class="sec"><h4>Enfermedades relacionadas</h4><div class="chips">${list.slice(0, 12).map(d => `<button class="chip" data-dis="${d.id}">${esc(d.n)}</button>`).join('')}</div></div>`;
}

// ---------------------------------------------------------------- IA
let samplePromise = null;
const aiCfg = () => store.get('ai', { provider: window.claude?.use ? 'claude' : 'none', url: '', model: '' });
const AI = makeAI(aiCfg);
function getSample() { if (!samplePromise) samplePromise = (async () => { try { return window.claude?.use ? await window.claude.use('sample') : null; } catch { return null; } })(); return samplePromise; }
const AI_RULES = `Eres un cirujano docente y profesor de anatomía humana para estudiantes de medicina. Responde SIEMPRE en español, con precisión, de forma clara y estructurada (párrafos cortos o viñetas), sin inventar datos. Integra anatomía descriptiva y topográfica, anatomía quirúrgica (referencias, abordajes, relaciones peligrosas, variantes, errores comunes) y correlación clínica cuando aplique. Usa la terminología anatómica en español y, cuando ayude, en latín. Si te preguntan por diagnóstico o tratamiento de una persona real, recuerda que es contenido educativo y que debe consultar a un profesional. Respuestas de 250 palabras como máximo salvo que pidan más.`;
function contextFor(id) {
  if (id.startsWith('st:')) { const d = info(id.slice(3)); return `Estructura en pantalla: ${d.es} (${d.la}; ${d.en}). Sistema: ${SYS[d.sys].name}.\nFunción: ${d.fn}\nIrrigación: ${d.irr}\nInervación: ${d.inerv}\nRelaciones: ${d.rel}\nClínica: ${d.clin}\nNotas quirúrgicas: ${Object.values(d.qx || {}).join(' ')}`.slice(0, 6000); }
  if (id.startsWith('dz:')) { const d = DIS[id.slice(3)]; return `Enfermedad en pantalla: ${d.n}. Definición: ${d.def} Epidemiología: ${d.epi} Fisiopatología: ${d.fis} Clínica: ${d.sig} Diagnóstico: ${d.dx} Tratamiento: ${d.tx}`.slice(0, 6000); }
  return 'El estudiante está explorando el atlas 3D (modelo ' + (S.sex === 'male' ? 'masculino' : 'femenino') + ').';
}
function renderChat(el, id, hint) {
  const chat = S.chats[id] ||= { turns: [], busy: false };
  el.innerHTML = `<p class="muted" style="font-size:12.5px;margin:0 0 10px">${esc(hint)}</p><div class="chat" id="chatlog"></div>
    <form class="chatbox" id="chatform"><input id="chatin" placeholder="Escribe tu pregunta…" aria-label="Pregunta" autocomplete="off"><button class="btn pri" id="chatsend">Enviar</button></form>
    <div class="chips" style="margin-top:8px" id="sugg"></div><p class="muted" id="aistate" style="font-size:11.5px;margin-top:10px"></p>`;
  const log = $('#chatlog', el);
  const paint = () => { log.innerHTML = chat.turns.map(t => `<div class="msg ${t.role === 'user' ? 'u' : 'a'}">${esc(t.content)}</div>`).join(''); };
  paint();
  const sugg = id.startsWith('st:') ? ['¿Qué estructuras peligrosas hay al abordarla?', 'Explícame su irrigación como en un examen', 'Dame un caso clínico sobre esta estructura'] : id.startsWith('dz:') ? ['Resume el algoritmo diagnóstico', '¿Qué preguntaría un examinador?', 'Diagnóstico diferencial principal'] : ['¿Qué es el triángulo de Calot?', 'Diferencias entre pelvis masculina y femenina', 'Explícame el plexo braquial'];
  $('#sugg', el).innerHTML = sugg.map(s => `<button class="chip" type="button">${esc(s)}</button>`).join('');
  $$('#sugg .chip', el).forEach(b => b.onclick = () => { $('#chatin', el).value = b.textContent; send(); });
  AI.available().then(ok => { const c = aiCfg(); $('#aistate', el).textContent = ok ? `Tutor de IA opcional: ${AI_PROVIDERS[c.provider]}${c.model ? ' · ' + c.model : ''}. Verifica siempre con fuentes; es material educativo.` : 'El tutor de IA es opcional y está desactivado. Puedes configurarlo en Ajustes (Ollama local, un servidor compatible con OpenAI, o Claude dentro de claude.ai). El resto del atlas funciona sin IA.'; });
  $('#chatform', el).onsubmit = e => { e.preventDefault(); send(); };
  async function send() {
    const inp = $('#chatin', el); const txt = inp.value.trim(); if (!txt || chat.busy) return;
    const okAI = await AI.available();
    chat.turns.push({ role: 'user', content: txt }); inp.value = '';
    if (!okAI) { chat.turns.push({ role: 'assistant', content: 'El tutor de IA está desactivado. Actívalo en Ajustes con un modelo local (Ollama o un servidor compatible con OpenAI) o abre el atlas dentro de claude.ai. Mientras tanto, la Ficha y el Tutor cirujano contienen la información de esta estructura.' }); paint(); return; }
    chat.busy = true; chat.turns.push({ role: 'assistant', content: 'Pensando…' }); paint(); log.lastElementChild?.scrollIntoView({ block: 'nearest' });
    const hist = chat.turns.slice(0, -1).slice(-10); while (hist[0]?.role === 'assistant') hist.shift();
    try {
      const text = await AI.chat(AI_RULES + '\n\n' + contextFor(id), hist, t => { chat.turns[chat.turns.length - 1].content = t; const last = log.lastElementChild; if (last) last.textContent = t; });
      chat.turns[chat.turns.length - 1].content = text;
    } catch (e) {
      chat.turns[chat.turns.length - 1].content = e?.text || ({ not_granted: 'No se autorizó el uso de Claude en este atlas.', rate_limited: 'Demasiadas preguntas seguidas; espera un momento e inténtalo de nuevo.', sampling_disabled: 'Claude no está disponible para esta cuenta.', unavailable: 'Claude solo está disponible dentro de claude.ai.' }[e?.code] || (e instanceof TypeError ? 'No se pudo conectar con el servidor de IA local. ¿Está en marcha y permite peticiones desde este origen (CORS; en Ollama: variable OLLAMA_ORIGINS)?' : 'No se pudo obtener respuesta. Inténtalo de nuevo.'));
    }
    chat.busy = false; paint();
  }
}

// ---------------------------------------------------------------- enfermedades
function renderDiseaseList(el) {
  const f = S.dFilter;
  const sysIn = [...new Set(DISEASES.map(d => d.sys))];
  el.innerHTML = `<div class="disclaimer">${I.warn}<span><b>Contenido solo educativo.</b> No sustituye la consulta, el diagnóstico ni el tratamiento por un profesional de la salud.</span></div>
    <div class="filters"><input type="search" id="dq" placeholder="Buscar por nombre o síntomas (p. ej., «dolor torácico»)" value="${esc(f.q)}" aria-label="Buscar enfermedad o síntoma">
      <div class="chipscroll" id="dsys"><button class="chip" data-s="all" aria-pressed="${f.sys === 'all'}">Todos</button>${SYSTEMS.filter(s => sysIn.includes(s.id)).map(s => `<button class="chip" data-s="${s.id}" aria-pressed="${f.sys === s.id}"><span class="sw" style="background:${s.col}"></span>${s.name}</button>`).join('')}</div>
      <div class="row" style="flex-wrap:wrap;gap:6px"><span class="eyebrow">Sexo</span>${[['all', 'Ambos'], ['female', 'Mujer'], ['male', 'Hombre']].map(([v, n]) => `<button class="chip" data-x="${v}" aria-pressed="${f.sex === v}">${n}</button>`).join('')}<span class="eyebrow" style="margin-left:8px">Tipo</span>${[['all', 'Todas'], ['cancer', 'Cáncer'], ['infeccion', 'Infecciones']].map(([v, n]) => `<button class="chip" data-tg="${v}" aria-pressed="${f.tag === v}">${n}</button>`).join('')}</div></div>
    <div class="eyebrow" style="margin:6px 0">Ordenadas por prevalencia mundial aproximada</div><div class="dlist" id="dl"></div>`;
  const draw = () => {
    const terms = norm(f.q).split(/\s+/).filter(Boolean);
    const list = DISEASES.filter(d => (f.sys === 'all' || d.sys === f.sys) && (f.sex === 'all' || !d.sex || d.sex === f.sex) && (f.tag === 'all' || (d.tags || []).includes(f.tag)) && (!terms.length || terms.every(t => norm([d.n, d.en, d.sym, d.sig].join(' ')).includes(t))));
    $('#dl', el).innerHTML = list.map(d => `<button class="ditem ${S.disease === d.id ? 'on' : ''}" data-d="${d.id}"><b>${esc(d.n)}</b><span class="pv">${fmtP(d.p)}</span><small>${esc(SYS[d.sys].name)}${d.sex ? ' · ' + (d.sex === 'female' ? 'solo mujer' : 'solo hombre') : ''}${(d.tags || []).includes('cancer') ? ' · cáncer' : ''}${(d.tags || []).includes('infeccion') ? ' · infección' : ''}</small></button>`).join('') || '<p class="muted">No hay coincidencias. Prueba con otros síntomas.</p>';
    $$('[data-d]', el).forEach(b => b.onclick = () => openDisease(b.dataset.d));
  };
  $('#dq', el).oninput = e => { f.q = e.target.value; draw(); };
  $$('[data-s]', el).forEach(b => b.onclick = () => { f.sys = b.dataset.s; $$('[data-s]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  $$('[data-x]', el).forEach(b => b.onclick = () => { f.sex = b.dataset.x; $$('[data-x]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  $$('[data-tg]', el).forEach(b => b.onclick = () => { f.tag = b.dataset.tg; $$('[data-tg]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  draw();
}
function fmtP(p) { return p >= 1000 ? (p / 1000).toLocaleString('es', { maximumFractionDigits: 1 }) + ' mil M' : p >= 1 ? Math.round(p).toLocaleString('es') + ' M' : Math.round(p * 1000).toLocaleString('es') + ' mil'; }
function openDisease(id) {
  const d = DIS[id]; if (!d) return;
  S.mode = 'disease'; S.disease = id; S.rightTab = 'ficha';
  if (d.sex && d.sex !== S.sex) { toast(`Cambiando al modelo ${d.sex === 'female' ? 'femenino' : 'masculino'} para esta enfermedad`); loadModel(d.sex).then(() => applyDisease(id, true)); }
  else applyDisease(id, true);
  if (isMobile()) closeLeft(); else { S.leftOpen = true; renderLeft(); }
  openRight('disease');
}
function applyDisease(id, focus) {
  const d = DIS[id]; if (!d) return;
  if (d.sys === 'emb' && S.sex === 'female') { viewer.state.sysOn.emb = true; viewer.state.pregnancy.on = true; viewer.state.pregnancy.week = id === 'ectopico' ? 8 : 32; }
  const organs = (d.organs || []).filter(o => viewer.expandKey(o).length);
  viewer.showDisease({ organs, lesions: (d.les || []).filter(l => viewer.expandKey(l.at).length), color: '#d9480f' });
  refreshLabels();
  if (focus) { const keys = organs.flatMap(o => viewer.expandKey(o)); if (keys.length) viewer.focusKeys(keys); }
}
function closeDisease() { S.disease = null; viewer.showDisease(null); if (viewer.state.pregnancy.on && S.study !== 'x') { } refreshLabels(); closeRight(); renderLeft(); }
function renderDiseaseDetail(R, grip) {
  const d = DIS[S.disease]; const sy = SYS[d.sys];
  const srcs = (d.src || []).map(s => s.startsWith('msd:') ? msdTopic(s.slice(4)) : SRC[s]).filter(Boolean);
  R.innerHTML = `${grip}<div class="dhead" style="align-items:flex-start"><div class="card-head" style="flex:1;min-width:0"><span class="eyebrow">${esc(sy.name)}${d.sex ? ' · ' + (d.sex === 'female' ? 'mujer' : 'hombre') : ''}</span><h2>${esc(d.n)}</h2><div class="en">${esc(d.en)}</div></div><button class="iconbtn" style="width:30px;height:30px" id="rclose" aria-label="Cerrar">${I.x}</button></div>
    <div class="tabs" role="tablist">${[['ficha', 'Ficha clínica'], ['ia', 'Preguntar a la IA']].map(([t, n]) => `<button role="tab" data-rt="${t}" aria-selected="${S.rightTab === t}">${n}</button>`).join('')}</div><div class="dbody" id="rbody"></div>`;
  $$('[data-rt]', R).forEach(b => b.onclick = () => { S.rightTab = b.dataset.rt; renderRight(); });
  const body = $('#rbody', R);
  if (S.rightTab === 'ia') return renderChat(body, 'dz:' + d.id, `Contexto: ${d.n}.`);
  const organs = [...new Set((d.organs || []).flatMap(o => viewer.expandKey(o, true)))];
  body.innerHTML = `<div class="disclaimer">${I.warn}<span>Contenido solo educativo. No sustituye la consulta médica.</span></div>
    <div class="eyebrow">Órganos resaltados en el modelo</div><div class="chips">${organs.map(k => `<button class="chip" data-k="${k}">${esc(STRUCT[k]?.es || k)}</button>`).join('') || '<span class="muted">Afectación sistémica</span>'}</div>
    ${[['Definición', d.def], ['Epidemiología', d.epi], ['Fisiopatología', d.fis], ['Factores de riesgo', d.fr], ['Signos y síntomas', d.sig], ['Diagnóstico', d.dx], ['Tratamiento', d.tx], ['Complicaciones', d.comp], ['Pronóstico', d.pro], ['Prevención', d.pre], ['Diferencias entre hombre y mujer', d.sexo]].filter(x => x[1] && x[1] !== '—').map(([h, t]) => `<div class="sec"><h4>${h}</h4><p>${esc(t)}</p></div>`).join('')}
    <div class="sec"><h4>Fuentes</h4><ol class="src">${srcs.map(s => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a></li>`).join('')}</ol></div>
    <div class="actions"><button class="btn" id="dzFc">${I.cards}Añadir a flashcards</button><button class="btn" id="dzCase">${I.quiz}Caso clínico</button></div>`;
  $$('[data-k]', body).forEach(b => b.onclick = () => { const ks = viewer.expandKey(b.dataset.k); viewer.focusKeys(ks.length ? ks : [b.dataset.k]); if (!viewer.S.get(b.dataset.k)?.replaced) { viewer.select(b.dataset.k); S.selected = b.dataset.k; } refreshLabels(); });
  $('#dzFc', body).onclick = () => { const idd = 'd:' + d.id; if (!fc[idd]) { fc[idd] = { ef: 2.5, iv: 0, due: Date.now(), n: 0 }; saveProg(); } toast('Añadida a tus flashcards'); };
  $('#dzCase', body).onclick = () => { S.mode = 'study'; S.study = 'quiz'; startQuiz({ type: 'case', scope: d.sys, n: 5 }); S.leftOpen = true; renderLeft(); };
}

// ---------------------------------------------------------------- estudio
function endStudyVisuals() { if(S.quiz){finishQuiz();S.quiz=null;} $('#quizbanner').hidden = true; if (S.tour || S.flash?.iso) { viewer.isolate(null); S.tour = null; } refreshLabels(); }
function renderStudy(el) {
  const items = [['learn', 'Aprender', I.route], ['quiz', 'Exámenes', I.quiz], ['flash', 'Flashcards', I.cards], ['oral', 'Oral', I.mic], ['progress', 'Progreso', I.chart], ['notes', 'Cuaderno', I.book]];
  el.innerHTML = `<button class="btn" id="iaOpen" style="width:100%;margin-bottom:10px">${I.chat}Preguntar al tutor IA</button><div class="studynav">${items.map(([id, n, ic]) => `<button data-st="${id}" aria-current="${S.study === id ? 'page' : 'false'}">${ic}${n}</button>`).join('')}</div><div id="sbody"></div>`;
  $('#iaOpen', el).onclick = () => { if (isMobile()) closeLeft(); S.rightTab = 'ia'; openRight(S.selected ? 'struct' : 'iaonly'); };
  $$('[data-st]', el).forEach(b => b.onclick = () => { if (S.study !== b.dataset.st) { endStudyVisuals(); S.quiz = null; } S.study = b.dataset.st; renderLeft(); });
  const sb = $('#sbody', el);
  ({ learn: renderLearn, quiz: renderQuiz, flash: renderFlash, oral: renderOral, progress: renderProgress, notes: renderNotebook })[S.study](sb);
}
// --- Aprender
const presentKeys = () => [...viewer.S.keys()].filter(k => STRUCT[k] && !viewer.S.get(k).replaced);
function tourKeys(t) {
  const keys = presentKeys().filter(k => t.kind === 'sys' ? STRUCT[k].sys === t.id : REGIONS.find(r => r.id === t.id).match.includes(STRUCT[k].reg));
  const seen = new Set(); return keys.filter(k => { const b = STRUCT[k].base; if (seen.has(b)) return false; seen.add(b); return true; }).sort((a, b) => STRUCT[b].layer - STRUCT[a].layer || viewer.S.get(b).center.y - viewer.S.get(a).center.y);
}
function renderLearn(el) {
  if (S.tour) return renderTourStep(el);
  el.innerHTML = `<p class="muted" style="margin:0 0 10px;font-size:13px">Recorridos guiados: el modelo se aísla y centra cada estructura mientras el tutor la explica.</p>
    <div class="eyebrow">Por sistema</div><div class="chips" style="margin-bottom:12px">${SYSTEMS.filter(s => presentKeys().some(k => STRUCT[k].sys === s.id)).map(s => `<button class="chip" data-tour="sys:${s.id}"><span class="sw" style="background:${s.col}"></span>${s.name}</button>`).join('')}</div>
    <div class="eyebrow">Por región</div><div class="chips">${REGIONS.map(r => `<button class="chip" data-tour="reg:${r.id}">${r.name}</button>`).join('')}</div>`;
  $$('[data-tour]', el).forEach(b => b.onclick = () => { const [kind, id] = b.dataset.tour.split(':'); startTour(kind, id); });
}
function startTour(kind, id) {
  const t = { kind, id }; const keys = tourKeys(t); if (!keys.length) return toast('No hay estructuras para este recorrido en este modelo');
  if (kind === 'sys' && id === 'emb') { setPreg(true); }
  S.tour = { ...t, keys, i: -1, name: kind === 'sys' ? SYS[id].name : REGIONS.find(r => r.id === id).name };
  apply(() => viewer.isolate(keys)); viewer.focusKeys(keys); renderLeft();
}
function renderTourStep(el) {
  const t = S.tour; const n = t.keys.length;
  let html = `<div class="row" style="justify-content:space-between"><span class="eyebrow">Recorrido · ${esc(t.name)}</span><span class="tour-step">${t.i < 0 ? 'Introducción' : `${t.i + 1} / ${n}`}</span></div><div class="bar" style="margin:6px 0 12px"><i style="width:${((t.i + 1) / n * 100).toFixed(1)}%"></i></div>`;
  if (t.i < 0) {
    html += `<h3 class="q">${esc(t.name)}</h3><p>${esc(t.kind === 'sys' ? SYS_INTRO[t.id] : `Recorrido topográfico de la región: ${t.name}. Se mostrarán ${n} estructuras de la más profunda a la más superficial.`)}</p><p class="muted" style="font-size:12.5px">${n} estructuras · usa los botones o toca una estructura del modelo para abrir su ficha.</p>`;
  } else {
    const k = t.keys[t.i]; const d = info(k);
    html += `<h3 class="q" style="margin-bottom:2px">${esc(d.es)}</h3><div class="latin" style="color:var(--ink2);margin-bottom:8px">${esc(d.la)}</div>
      <div class="sec"><h4>Qué es y qué hace</h4><p>${esc(first(d.fn, 2))}</p></div>
      ${d.clin && d.clin !== '—' ? `<div class="sec"><h4>Perla clínica</h4><p>${esc(first(d.clin, 2))}</p></div>` : ''}
      ${d.qx?.ana && d.qx.ana !== '—' ? `<div class="sec qx"><h4>Perla quirúrgica</h4><p>${esc(d.qx.ana)}</p></div>` : ''}`;
  }
  html += `<div class="actions" style="margin-top:16px"><button class="btn" id="tPrev" ${t.i < 0 ? 'disabled' : ''}>Anterior</button><button class="btn pri" id="tNext">${t.i >= n - 1 ? 'Terminar' : 'Siguiente'}</button>${t.i >= 0 ? '<button class="btn" id="tCard">Ver ficha</button>' : ''}<button class="btn ghost" id="tExit">Salir</button></div>`;
  el.innerHTML = html;
  const go = (i) => { t.i = i; if (i >= 0) { const k = t.keys[i]; S.selected = k; viewer.select(k); mark(STRUCT[k].base); viewer.focus(k); refreshLabels(); } renderLeft(); };
  $('#tPrev', el).onclick = () => go(t.i - 1);
  $('#tNext', el).onclick = () => { if (t.i >= n - 1) { toast('Recorrido completado'); endStudyVisuals(); renderLeft(); } else go(t.i + 1); };
  $('#tExit', el).onclick = () => { endStudyVisuals(); renderLeft(); };
  $('#tCard', el) && ($('#tCard', el).onclick = () => { S.rightTab = 'ficha'; openRight('struct'); });
}
// --- Quiz
function mask(text, d) {
  let t = String(text || ''); const words = [d.es, d.es.split(/[ (]/)[0], d.la.split(' ')[0]].filter(w => w && w.length > 3);
  for (const w of words) t = t.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '▢▢▢');
  return t;
}
function inScope(k, scope) {
  const s = STRUCT[k]; if (!s || s.review) return false; // no preguntar por estructuras con identidad o lateralidad no comprobada
  if (scope === 'all') return true;
  if (scope.startsWith('reg:')) { if (!REG) REG = computeRegions(); return !!REG?.R[scope.slice(4)]?.has(k); }
  if (scope === 'err') { const p = prog[s.base]; return !!(p && p.w > 0 && p.w >= p.c); }
  if (scope === 'fav') return store.get('favs', []).includes(s.base);
  if (scope.startsWith('list:')) return (store.get('lists', {})[scope.slice(5)] || []).includes(s.base);
  return s.sys === scope;
}
function structPool(scope) { const seen = new Set(); return presentKeys().filter(k => { const s = STRUCT[k]; if (!inScope(k, scope)) return false; if (s.key.startsWith('preg_') && !viewer.state.pregnancy.on) return false; if (s.detail || seen.has(s.base)) return false; seen.add(s.base); return !!CONTENT[s.base]; }); }
// Preguntas sobre piezas detalladas: inervación, inserción, acción, articulaciones, número FDI, función cortical…
function detailQuestion(type, scope) {
  const pool = presentKeys().filter(k => { const s = STRUCT[k]; return s.detail && inScope(k, scope); });
  if (type === 'point') {
    const P = pool.filter(k => viewer.S.get(k).radius > 0.01 && !['artery', 'vein'].includes(STRUCT[k].kind)); if (!P.length) return null;
    const k = pick(P); const d = info(k);
    return { type: 'point', q: `Señala en el modelo: ${d.es}`, ask: 'Toca la pieza en el modelo 3D (puedes rotar y acercar).', ans: k, explain: d.hy?.[0] ? `${d.hy[0][0]}: ${first(d.hy[0][1], 1)}` : (d.note || '') };
  }
  const withHy = pool.filter(k => highYield(STRUCT[k]).hy.length || highYield(STRUCT[k]).note); if (withHy.length < 4) return null;
  const k = pick(withHy); const d = info(k);
  const facts = [...(d.hy || [])]; if (d.note) facts.push(['Dato clave', d.note]);
  const [h, t] = pick(facts.filter(f => !['Tipo', 'Clínica'].includes(f[0])) .length ? facts.filter(f => !['Tipo', 'Clínica'].includes(f[0])) : facts);
  const others = shuffle(withHy.filter(x => x !== k && STRUCT[x].kind === d.kind)).map(x => { const dd = info(x); const f = [...(dd.hy || []), ...(dd.note ? [['Dato clave', dd.note]] : [])].find(f => f[0] === h); return f && f[1] !== t ? { id: x, t: first(f[1], 1) } : null; }).filter(Boolean);
  const uniq = []; for (const o of others) if (!uniq.some(u => u.t === o.t)) uniq.push(o);
  if (uniq.length < 3) return null;
  const label = { 'Origen': 'el origen', 'Inserción': 'la inserción', 'Inervación': 'la inervación', 'Acción': 'la acción', 'Irrigación': 'la irrigación', 'Articulaciones': 'las articulaciones', 'Accidentes y referencias': 'los accidentes óseos', 'Notación FDI': 'la notación FDI', 'Características': 'las características', 'Dato clave': 'el dato clave', 'Nivel': 'el nivel', 'Estructura': 'la estructura', 'Une': 'la unión' }[h] || h.toLowerCase();
  return { type: 'det', q: `¿${/^(los|las) /.test(label) ? 'Cuáles son' : 'Cuál es'} ${label} de «${d.es}»?`, opts: shuffle([{ id: k, t: first(t, 1) }, ...uniq.slice(0, 3)]), ans: k, explain: `${h}: ${t}`, k };
}
function makeQuestion(type, scope) {
  const pool = structPool(scope); const all = structPool('all');
  const distract = (k, n, f) => shuffle((pool.length >= 5 ? pool : all).filter(x => x !== k && f(x))).slice(0, n);
  if (type === 'mixed') type = pick(['fn', 'inerv', 'irr', 'latin', 'point', 'point', 'case', 'det', 'det', 'det']);
  if (type === 'det' || (type === 'point' && viewer.detailLoaded && Math.random() < 0.7)) {
    const q = detailQuestion(type, scope); if (q) return q;
  }
  if (type === 'case') {
    const dl = DISEASES.filter(d => (scope === 'all' || d.sys === scope) && (!d.sex || d.sex === S.sex));
    const src = dl.length >= 4 ? dl : DISEASES.filter(d => !d.sex || d.sex === S.sex);
    const d = pick(src); const others = shuffle(src.filter(x => x.id !== d.id && (x.sys === d.sys || src.length < 8))).slice(0, 3);
    const age = d.sys === 'emb' ? 29 : d.id === 'otitis' || d.id === 'apendicitis' ? 17 : 35 + Math.floor(Math.random() * 35);
    const who = d.sex === 'female' || (d.sys === 'emb') ? 'Mujer' : d.sex === 'male' ? 'Varón' : pick(['Mujer', 'Varón']);
    return { type: 'case', q: `${who} de ${age} años. ${first(d.sig, 2)} Antecedentes relevantes: ${first(d.fr, 1).toLowerCase()}`, ask: '¿Cuál es el diagnóstico más probable?', opts: shuffle([d, ...others]).map(x => ({ id: x.id, t: x.n })), ans: d.id, explain: `${d.n}. ${first(d.dx, 2)}`, dz: d.id };
  }
  const k = pick(pool.length ? pool : all); const d = info(k);
  if (type === 'point') {
    const t = `Señala en el modelo: ${d.es}`;
    return { type: 'point', q: t, ask: 'Toca la estructura en el modelo 3D.', ans: k, explain: first(d.fn, 1) };
  }
  if (type === 'latin') { const ds = distract(k, 3, x => true); return { type, q: `¿Cuál es el nombre en latín de «${d.es}»?`, opts: shuffle([k, ...ds]).map(x => ({ id: x, t: STRUCT[x].la })), ans: k, explain: `${d.es} = ${d.la} (${d.en}).`, k }; }
  const field = type === 'fn' ? 'fn' : type === 'inerv' ? 'inerv' : 'irr';
  if (field !== 'fn' && (!d[field] || d[field] === '—')) return makeQuestion('fn', scope);
  if (type === 'fn') { const ds = distract(k, 3, x => true); return { type, q: `¿Qué estructura corresponde a esta descripción?`, quote: mask(first(d.fn, 2), d), opts: shuffle([k, ...ds]).map(x => ({ id: x, t: STRUCT[x].es })), ans: k, explain: first(d.clin, 1), k }; }
  const ds = distract(k, 3, x => CONTENT[STRUCT[x].base]?.[field] && CONTENT[STRUCT[x].base][field] !== '—' && CONTENT[STRUCT[x].base][field] !== d[field]);
  return { type, q: `¿Cuál es la ${field === 'inerv' ? 'inervación' : 'irrigación'} de «${d.es}»?`, opts: shuffle([k, ...ds]).map(x => ({ id: x, t: first(CONTENT[STRUCT[x].base][field], 1) })), ans: k, explain: d[field], k };
}
function finishQuiz(){
  const z=S.quiz;if(!z)return;
  if(z.savedScene){viewer.restoreState(z.savedScene);z.savedScene=null}
  viewer.exam=false;viewer.setLabels(z.labelsBefore!==false);viewer.spotlight(null);
  $('#quizbanner').hidden=true;refreshLabels();
}
function startQuiz(cfg) {
  closeRight();S.erase=false;S.multiMode=false;
  cfg.nolabels=cfg.nolabels||['point','inverse','dissect'].includes(cfg.type);
  viewer.exam=cfg.nolabels;
  S.quiz = { ...cfg,labelsBefore:viewer.state.labels,savedScene:viewer.isNull?null:viewer.captureState(), i: 0, score: 0, log: [], cur: null, t0: Date.now() }; if (cfg.nolabels) { S.quiz.labelsBefore = viewer.state.labels; viewer.setLabels(false); } nextQ(); }
function nextQ() {
  const z = S.quiz; if (z.i >= z.n) {
    z.cur = null; $('#quizbanner').hidden = true;
    if (!z.saved) { z.saved = true; const ex = store.get('exams', []); ex.unshift({ t: Date.now(), type: z.type, scope: z.scope, n: z.n, score: z.score, secs: Math.round((Date.now() - z.t0) / 1000), nolabels: !!z.nolabels }); store.set('exams', ex.slice(0, 200)); }
    finishQuiz();
    renderLeft(); return; }
  if(z.savedScene)viewer.restoreState(z.savedScene,false);
  viewer.select(null);S.selected=null;viewer.spotlight(null);
  z.cur = ['inverse','dissect'].includes(z.type)?practice(z.type,presentKeys().filter(k=>inScope(k,z.scope)),STRUCT,viewer,shuffle):makeQuestion(z.type,z.scope);
  if(!z.cur){finishQuiz();S.quiz=null;renderLeft();toast('No hay suficientes piezas verificables en este ámbito.');return}
  if(z.cur.type==='inverse'){reveal(z.cur.ans);viewer.select(z.cur.ans);viewer.spotlight(z.cur.ans);viewer.focus(z.cur.ans)}
  if(z.cur.type==='point')viewer.setLabels(false);else if(!z.nolabels)viewer.setLabels(z.labelsBefore);
   z.cur.done = false;
  if (z.cur.type === 'point') { const k = z.cur.ans;
    if(z.cur.dissect){
      const st=viewer.state;st.isolate=null;st.hidden.clear();st.region=null;st.peel=0;st.sysOn.teg=true;st.sysOn[STRUCT[k].sys]=true;st.sysOpacity={};st.opacity={};viewer.applyAll();
    }else reveal(k); viewer.select(null); S.selected = null; viewer.view('anterior'); const b = $('#quizbanner'); b.textContent = z.cur.q; b.hidden = false; if (isMobile()) closeLeft(); }
  else $('#quizbanner').hidden = true;
  renderLeft();
}
function answerPoint(key) {
  const z = S.quiz; const c = z.cur; if (!key) { toast('No tocaste ninguna estructura; inténtalo otra vez'); return; }
  const ok = key === c.ans || viewer.members(c.ans).includes(key)|| (STRUCT[key]?.base === STRUCT[c.ans].base && !STRUCT[c.ans].side);
  c.done = true; c.picked = key; c.ok = ok; z.score += ok ? 1 : 0; z.log.push({sys:STRUCT[c.ans].sys, q: c.q, ok, a: STRUCT[c.ans].es }); mark(STRUCT[c.ans].base, ok);
  $('#quizbanner').hidden = true; S.selected = c.ans; viewer.select(c.ans); viewer.focus(c.ans); refreshLabels();
  toast(ok ? '¡Correcto!' : `Era: ${STRUCT[c.ans].es}`); S.leftOpen = true; renderLeft();
}
function renderQuiz(el) {
  const z = S.quiz;
  if (!z) {
    const sysOpts = SYSTEMS.filter(s => structPool(s.id).length >= 3);
    el.innerHTML = `<p class="muted" style="margin:0 0 10px;font-size:13px">Preguntas generadas a partir del contenido del atlas.</p>
      <div class="field"><span class="eyebrow">Tipo</span><div class="chips" id="qt">${[['mixed', 'Mixto'], ['det', 'Detalle (músculos, huesos, dientes, encéfalo)'], ['fn', 'Opción múltiple'], ['point', 'Señala en 3D'],['inverse','Identificación inversa'],['dissect','Disección'], ['case', 'Casos clínicos'], ['latin', 'Nomenclatura latina']].map(([v, n], i) => `<button class="chip" data-v="${v}" aria-pressed="${i === 0}">${n}</button>`).join('')}</div></div>
      <div class="field"><span class="eyebrow">Ámbito</span><select id="qs" style="height:34px;border-radius:8px;border:1px solid var(--line);background:var(--panel2);padding:0 8px"><option value="all">Acumulativo (todo el atlas)</option>
        <optgroup label="Por sistema">${sysOpts.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</optgroup>
        <optgroup label="Por región">${REGION_DEF.filter(r => r[0] !== 'todo').map(([id, n]) => `<option value="reg:${id}">${n}</option>`).join('')}</optgroup>
        <optgroup label="Personal"><option value="err">Repaso de mis errores</option><option value="fav">Mis favoritos</option>${Object.keys(store.get('lists', {})).map(l => `<option value="list:${esc(l)}">Lista: ${esc(l)}</option>`).join('')}</optgroup></select></div>
      <label class="row" style="font-size:13px;margin:6px 0"><input type="checkbox" id="qnolab" checked> Modo sin etiquetas (simulación de examen práctico)</label>
      <div class="field"><span class="eyebrow">Número de preguntas</span><div class="chips" id="qn">${[5, 10, 20].map((v, i) => `<button class="chip" data-v="${v}" aria-pressed="${i === 1}">${v}</button>`).join('')}</div></div>
      <button class="btn pri" id="qgo" style="margin-top:8px">Empezar</button>`;
    let type = 'mixed', n = 10;
    $$('#qt .chip', el).forEach(b => b.onclick = () => { type = b.dataset.v; $$('#qt .chip', el).forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $$('#qn .chip', el).forEach(b => b.onclick = () => { n = +b.dataset.v; $$('#qn .chip', el).forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $('#qgo', el).onclick = () => { const scope = $('#qs', el).value; const avail = ['det','inverse','dissect'].includes(type) ? presentKeys().filter(k => STRUCT[k].detail && inScope(k, scope)).length : structPool(scope).length;
      if (avail < 2 && scope !== 'all') return toast('No hay suficientes estructuras en este ámbito todavía'); startQuiz({ type, scope, n, nolabels: $('#qnolab', el).checked }); };
    return;
  }
  if (!z.cur) {
    const pct = Math.round(z.score / z.n * 100);
    el.innerHTML = `<div class="score"><b>${z.score}/${z.n}</b><span class="muted">${pct} % de aciertos</span></div><p>${pct >= 80 ? 'Excelente dominio.' : pct >= 60 ? 'Buen trabajo; repasa los fallos.' : 'Conviene repasar estos contenidos.'}</p>
      <div class="sec"><h4>Resultados por sistema</h4>${scores(z.log).map(([id,[hits,n]])=>`<p>${esc(SYS[id]?.name||id)} · ${hits}/${n}</p>`).join('')}</div>
      <div class="sec"><h4>Revisión</h4>${z.log.map(l => `<p style="margin:6px 0;font-size:13px"><span style="color:${l.ok ? 'var(--ok)' : 'var(--bad)'};font-weight:600">${l.ok ? '✓' : '✗'}</span> ${esc(l.q)} — <b>${esc(l.a)}</b></p>`).join('')}</div>
      <div class="actions"><button class="btn pri" id="qagain">Otra ronda</button><button class="btn" id="qnew">Cambiar configuración</button></div>`;
    $('#qagain', el).onclick = () => startQuiz({ type: z.type, scope: z.scope, n: z.n,nolabels:z.nolabels });
    $('#qnew', el).onclick = () => { S.quiz = null; renderLeft(); };
    return;
  }
  const c = z.cur;
  let html = `<div class="row" style="justify-content:space-between"><span class="eyebrow">Pregunta ${z.i + 1} de ${z.n}</span><span class="mono muted" style="font-size:12px">${z.score} aciertos</span></div><div class="bar" style="margin:6px 0 10px"><i style="width:${(z.i / z.n * 100).toFixed(1)}%"></i></div>`;
  html += `<p class="q">${esc(c.q)}</p>${c.quote ? `<blockquote style="margin:0 0 10px;padding:8px 12px;border-left:3px solid var(--accent);background:var(--panel2);border-radius:0 8px 8px 0;font-size:13.5px">${esc(c.quote)}</blockquote>` : ''}${c.ask ? `<p class="muted" style="margin:-4px 0 10px">${esc(c.ask)}</p>` : ''}`;
  if (c.type === 'point') {
    html += c.done ? `<div class="feedback"><b style="color:${c.ok ? 'var(--ok)' : 'var(--bad)'}">${c.ok ? 'Correcto' : 'Incorrecto'}</b>${!c.ok && c.picked ? ` — tocaste «${esc(STRUCT[c.picked]?.es || '')}»` : ''}. ${esc(c.explain)}</div>` : `<div class="actions"><button class="btn" id="qskip">No lo sé</button><button class="btn ghost" id="qpeel">Pelar una capa</button></div>`;
  } else {
    html += `<div class="opts">${c.opts.map(o => `<button class="opt ${c.done ? (o.id === c.ans ? 'ok' : o.id === c.picked ? 'bad' : '') : ''}" data-o="${o.id}" ${c.done ? 'disabled' : ''}>${esc(o.t)}</button>`).join('')}</div>`;
    if (c.done) html += `<div class="feedback">${esc(c.explain || '')}</div>`;
  }
  if (c.done) html += `<div class="actions"><button class="btn pri" id="qnext">${z.i + 1 >= z.n ? 'Ver resultado' : 'Siguiente'}</button>${c.dz ? `<button class="btn" id="qdz">Ver la enfermedad</button>` : ''}</div>`;
  html += `<button class="btn ghost" id="qquit" style="margin-top:6px">Terminar quiz</button>`;
  el.innerHTML = html;
  $$('[data-o]', el).forEach(b => b.onclick = () => {
    c.done = true; c.picked = b.dataset.o; const ok = c.picked === c.ans; z.score += ok ? 1 : 0;
    const ansName = c.type === 'case' ? DIS[c.ans].n : STRUCT[c.ans].es; z.log.push({sys:c.type==='case'?DIS[c.ans].sys:STRUCT[c.ans].sys, q: c.q.slice(0, 120), ok, a: ansName });
    if (c.type !== 'case') { mark(STRUCT[c.ans].base, ok); S.selected = c.ans; viewer.select(c.ans); reveal(c.ans); viewer.focus(c.ans); refreshLabels(); }
    renderLeft();
  });
  $('#qnext', el) && ($('#qnext', el).onclick = () => { z.i++; nextQ(); });
  $('#qdz', el) && ($('#qdz', el).onclick = () => openDisease(c.dz));
  $('#qskip', el) && ($('#qskip', el).onclick = () => answerPoint('__none__'));
  $('#qpeel', el) && ($('#qpeel', el).onclick = () => { apply(() => viewer.setPeel(Math.min(3, Math.floor(viewer.state.peel) + 1))); });
  $('#qquit', el).onclick = () => { finishQuiz();S.quiz = null; renderLeft(); };
}
// --- Flashcards (repetición espaciada SM-2)
const DECKS = { s: 'Estructuras (identificar y función)', l: 'Nomenclatura latina', d: 'Enfermedades' };
function deckCards(deck) {
  if (deck === 'd') return DISEASES.filter(d => !d.sex || d.sex === S.sex).map(d => 'd:' + d.id);
  return structPool('all').map(k => deck + ':' + STRUCT[k].base);
}
function keyForBase(base) { return presentKeys().find(k => STRUCT[k].base === base); }
function startFlash(deck) {
  const now = Date.now(); const cards = deckCards(deck);
  const due = cards.filter(id => fc[id] && fc[id].due <= now);
  const fresh = shuffle(cards.filter(id => !fc[id])).slice(0, 10);
  S.flash = { deck, queue: shuffle(due).concat(fresh), flipped: false, done: 0 };
  renderLeft();
}
function gradeFlash(id, g) {
  const c = fc[id] || { ef: 2.5, iv: 0, due: 0, n: 0 }; const q = [1, 3, 4, 5][g];
  if (q < 3) { c.n = 0; c.iv = 0; c.due = Date.now() + 60 * 1000; }
  else { c.n += 1; c.iv = c.n === 1 ? 1 : c.n === 2 ? 6 : Math.round(c.iv * c.ef); if (q === 5) c.iv = Math.round(c.iv * 1.3) || 2; c.due = Date.now() + c.iv * 86400000; }
  c.ef = Math.max(1.3, c.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  fc[id] = c; const [t, b] = id.split(':'); if (t !== 'd') mark(b, q >= 3); saveProg();
}
function renderFlash(el) {
  const F = S.flash; const now = Date.now();
  if (!F) {
    el.innerHTML = `<p class="muted" style="margin:0 0 10px;font-size:13px">Repetición espaciada (algoritmo SM-2): las tarjetas que fallas vuelven pronto; las que dominas se espacian.</p>${Object.entries(DECKS).map(([id, n]) => { const cards = deckCards(id); const due = cards.filter(c => fc[c] && fc[c].due <= now).length; const learned = cards.filter(c => fc[c]).length; return `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line)"><div style="flex:1"><b>${n}</b><div class="muted" style="font-size:12px">${cards.length} tarjetas · ${learned} estudiadas · <span style="color:var(--warn)">${due} pendientes hoy</span></div></div><button class="btn pri" data-deck="${id}">Estudiar</button></div>`; }).join('')}`;
    $$('[data-deck]', el).forEach(b => b.onclick = () => startFlash(b.dataset.deck));
    return;
  }
  const id = F.queue[0];
  if (!id) { el.innerHTML = `<p class="q">Sesión terminada</p><p>${F.done} tarjetas repasadas. Vuelve mañana para las siguientes.</p><button class="btn pri" id="fback">Volver a los mazos</button>`; $('#fback', el).onclick = () => { if (F.iso) viewer.isolate(null); S.flash = null; refreshLabels(); renderLeft(); }; return; }
  const [t, b] = id.split(':'); let front = '', back = '';
  if (t === 'd') { const d = DIS[b]; front = `<div class="eyebrow">Enfermedad</div><div class="front">${esc(d.n)}</div><p class="muted" style="margin:0">Define, cita 3 síntomas y la prueba diagnóstica clave.</p>`; back = `<p><b>Definición:</b> ${esc(first(d.def, 1))}</p><p><b>Clínica:</b> ${esc(first(d.sig, 2))}</p><p><b>Diagnóstico:</b> ${esc(first(d.dx, 1))}</p>`; }
  else {
    const k = keyForBase(b); const d = info(k);
    if (t === 's') { front = `<div class="eyebrow">Estructura resaltada en el modelo</div><div class="front">¿Qué estructura es y cuál es su función?</div><p class="muted" style="margin:0">Observa el modelo 3D (puedes rotarlo).</p>`; back = `<p class="front" style="margin:0">${esc(d.es)}</p><p class="latin" style="margin:0">${esc(d.la)}</p><p>${esc(first(d.fn, 2))}</p><p><b>Inervación:</b> ${esc(first(d.inerv, 1))}</p>`;
      if (!F.flipped || F.shown !== id) { F.shown = id; F.iso = true; S.selected = null; viewer.select(k); apply(() => viewer.isolate([k, ...(['skin'].filter(x => viewer.S.has(x)))])); viewer.setOpacity('skin', 0.08); viewer.focus(k); }
    } else { front = `<div class="eyebrow">Nomenclatura</div><div class="front">${esc(d.es)}</div><p class="muted" style="margin:0">¿Nombre en latín e inglés?</p>`; back = `<p class="latin front" style="margin:0">${esc(d.la)}</p><p class="muted">${esc(d.en)}</p>`; }
  }
  el.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="eyebrow">${DECKS[t]}</span><span class="mono muted" style="font-size:12px">${F.queue.length} restantes</span></div>
    <div class="flash">${front}${F.flipped ? `<hr style="border:0;border-top:1px solid var(--line);width:100%">${back}` : ''}</div>
    ${F.flipped ? `<div class="grade">${[['Otra vez', '<1 min'], ['Difícil', ''], ['Bien', ''], ['Fácil', '']].map(([n, s], i) => `<button data-g="${i}">${n}<small>${s || nextIv(id, i)}</small></button>`).join('')}</div>` : `<button class="btn pri" id="flip" style="width:100%;margin-top:10px">Mostrar respuesta</button>`}
    <button class="btn ghost" id="fquit" style="margin-top:8px">Terminar sesión</button>`;
  $('#flip', el) && ($('#flip', el).onclick = () => { F.flipped = true; renderLeft(); });
  $$('[data-g]', el).forEach(bt => bt.onclick = () => { const g = +bt.dataset.g; gradeFlash(id, g); F.queue.shift(); if (g === 0) F.queue.splice(Math.min(3, F.queue.length), 0, id); F.flipped = false; F.done++; viewer.setOpacity('skin', null); renderLeft(); });
  $('#fquit', el).onclick = () => { if (F.iso) { viewer.isolate(null); viewer.setOpacity('skin', null); } S.flash = null; refreshLabels(); renderLeft(); };
}
function nextIv(id, g) { const c = fc[id] || { ef: 2.5, iv: 0, n: 0 }; if (g === 0) return '<1 min'; const n = c.n + 1; let iv = n === 1 ? 1 : n === 2 ? 6 : Math.round(c.iv * c.ef); if (g === 3) iv = Math.round(iv * 1.3) || 2; if (g === 1) iv = Math.max(1, Math.round(iv * 0.6)); return iv + ' d'; }
// --- Examen oral simulado
function startOral(k) {
  const pool = structPool('all'); k = k && CONTENT[STRUCT[k].base] ? k : pick(pool); const d = info(k);
  const qs = [
    ['fn', `Describa la ${d.es.toLowerCase()}: localización y función principal.`, d.fn],
    ['irr', `¿Cuál es su irrigación?`, d.irr],
    ['inerv', `¿Cuál es su inervación?`, d.inerv],
    ['rel', `¿Con qué estructuras se relaciona?`, d.rel],
    ['clin', `Cite una correlación clínica relevante.`, d.clin],
    ['qx', `Pregunta del cirujano: ¿qué estructuras peligrosas debe respetar al abordarla y qué error es frecuente?`, [d.qx?.peligro, d.qx?.err].filter(x => x && x !== '—').join(' ')],
  ].filter(x => x[2] && x[2] !== '—');
  S.oral = { k, i: 0, qs, scores: [], shown: false, answers: [], ai: [] };
  S.selected = k; viewer.select(k); reveal(k); viewer.focus(k); refreshLabels();
}
function renderOral(el) {
  const O = S.oral;
  if (!O) {
    el.innerHTML = `<p class="muted" style="margin:0 0 10px;font-size:13px">Un examinador te hace preguntas encadenadas sobre una estructura, como en un examen oral de anatomía. Responde por escrito o en voz alta, compara con la respuesta modelo y califícate. Si abres el atlas dentro de Claude, la IA puede evaluar tus respuestas.</p>
      <div class="actions"><button class="btn pri" id="orand">Estructura al azar</button>${S.selected ? `<button class="btn" id="osel">Sobre: ${esc(STRUCT[S.selected].es)}</button>` : ''}</div>`;
    $('#orand', el).onclick = () => { startOral(null); renderLeft(); };
    $('#osel', el) && ($('#osel', el).onclick = () => { startOral(S.selected); renderLeft(); });
    return;
  }
  const d = info(O.k);
  if (O.i >= O.qs.length) {
    const tot = O.scores.reduce((a, b) => a + b, 0), max = O.qs.length * 2; const nota = Math.round(tot / max * 100) / 10;
    mark(d.base, tot / max >= 0.7);
    el.innerHTML = `<p class="eyebrow">Examen oral · ${esc(d.es)}</p><div class="score"><b>${nota.toLocaleString('es')}/10</b><span class="muted">${tot} de ${max} puntos</span></div><p>${nota >= 8 ? 'Defensa sólida: el tribunal quedaría satisfecho.' : nota >= 5 ? 'Aprobado; refuerza los puntos débiles.' : 'Necesitas repasar esta estructura antes del examen.'}</p>
      <div class="actions"><button class="btn pri" id="oagain">Otra estructura</button><button class="btn" id="oexit">Salir</button></div>`;
    $('#oagain', el).onclick = () => { startOral(null); renderLeft(); };
    $('#oexit', el).onclick = () => { S.oral = null; renderLeft(); };
    return;
  }
  const [, qtxt, model] = O.qs[O.i];
  el.innerHTML = `<div class="row" style="justify-content:space-between"><span class="eyebrow">Examen oral · ${esc(d.es)}</span><span class="tour-step">${O.i + 1} / ${O.qs.length}</span></div><div class="bar" style="margin:6px 0 10px"><i style="width:${(O.i / O.qs.length * 100).toFixed(1)}%"></i></div>
    <p class="q">«${esc(qtxt)}»</p>
    <textarea id="oans" placeholder="Escribe tu respuesta (opcional)…" aria-label="Tu respuesta">${esc(O.answers[O.i] || '')}</textarea>
    ${O.shown ? `<div class="sec"><h4>Respuesta modelo</h4><p>${esc(model)}</p></div>${O.ai[O.i] ? `<div class="feedback"><b>Evaluación del examinador (IA):</b><br>${esc(O.ai[O.i])}</div>` : ''}
      <p class="eyebrow" style="margin-top:12px">¿Cómo fue tu respuesta?</p><div class="grade" style="grid-template-columns:repeat(3,1fr)">${['No la sabía', 'Parcial', 'Completa'].map((n, i) => `<button data-os="${i}">${n}<small>${i} pt</small></button>`).join('')}</div>`
      : `<div class="actions"><button class="btn pri" id="oshow">Ver respuesta modelo</button><button class="btn" id="oai">Evaluar con IA</button></div>`}
    <button class="btn ghost" id="oquit" style="margin-top:8px">Terminar examen</button>`;
  $('#oans', el).oninput = e => O.answers[O.i] = e.target.value;
  $('#oshow', el) && ($('#oshow', el).onclick = () => { O.shown = true; renderLeft(); });
  $('#oai', el) && ($('#oai', el).onclick = async (e) => {
    const ans = (O.answers[O.i] || '').trim(); if (!ans) { toast('Escribe primero tu respuesta'); return; }
    const fn = await getSample(); if (!fn) { toast('La evaluación con IA solo funciona dentro de Claude'); O.shown = true; renderLeft(); return; }
    e.target.disabled = true; e.target.textContent = 'Evaluando…';
    try {
      const { text } = await fn(`${AI_RULES}\n\nActúa como examinador de un examen oral de anatomía. Pregunta: «${qtxt}» (estructura: ${d.es}).\nRespuesta modelo de referencia: ${model}\nRespuesta del estudiante: ${ans}\n\nEvalúa en 4–6 líneas: qué acertó, qué omitió o confundió, y una repregunta breve que haría un tribunal. Termina con «Calificación sugerida: 0, 1 o 2 puntos».`, { cache: false });
      O.ai[O.i] = text;
    } catch (err) { O.ai[O.i] = err?.text || 'No se pudo evaluar con IA.'; }
    O.shown = true; renderLeft();
  });
  $$('[data-os]', el).forEach(b => b.onclick = () => { O.scores[O.i] = +b.dataset.os; O.i++; O.shown = false; renderLeft(); });
  $('#oquit', el).onclick = () => { S.oral = null; renderLeft(); };
}
// --- Progreso
// universo de conceptos estudiables: una entrada por concepto (base), del sexo activo, independiente de las mallas cargadas
function studyUniverse() {
  const out = new Map();
  for (const [k, s] of Object.entries(STRUCT)) { if (s.sex && s.sex !== S.sex) continue; if (s.extra?.male && S.sex === 'female') continue; if (k.startsWith('preg_') && S.sex !== 'female') continue; if (!out.has(s.base)) out.set(s.base, k); }
  return out;
}
function progState(b) {
  const p = prog[b]; const f = fc['s:' + b]; const att = p ? p.c + p.w : 0;
  if (mastery(b) === 'dom') return 'dom';
  if (att > 0 || (f && f.n > 0)) return 'prac';
  if (p && p.s) return 'vis';
  return 'new';
}
function renderProgress(el) {
  const U = studyUniverse(); const cnt = { dom: 0, prac: 0, vis: 0, new: 0 }; const per = {}; const perR = {};
  if (!REG && !viewer.isNull) REG = computeRegions();
  let c = 0, w = 0; const errs = [];
  for (const [b, k] of U) {
    const st = progState(b); cnt[st]++;
    const t = STRUCT[k]; const P = per[t.sys] ||= { t: 0, d: 0, c: 0, w: 0 }; P.t++; if (st === 'dom') P.d++;
    const pr = prog[b]; if (pr) { c += pr.c; w += pr.w; P.c += pr.c; P.w += pr.w; if (pr.w > 0) errs.push([k, pr.w, pr.c]); }
    if (REG) for (const [id] of REGION_DEF) if (id !== 'todo' && REG.R[id].has(k)) { const Q = perR[id] ||= { t: 0, d: 0 }; Q.t++; if (st === 'dom') Q.d++; }
  }
  errs.sort((a, b) => b[1] - a[1]);
  const weak = Object.entries(per).filter(([, P]) => P.c + P.w >= 3).map(([sy, P]) => [sy, P.c / (P.c + P.w)]).sort((a, b) => a[1] - b[1]).slice(0, 3);
  const ex = store.get('exams', []); const tm = store.get('studyTime', {}); const today = new Date().toISOString().slice(0, 10);
  const week = Object.entries(tm).filter(([d]) => Date.now() - new Date(d).getTime() < 7 * 864e5).reduce((a, [, v]) => a + v, 0);
  const due = Object.entries(fc).filter(([, f]) => f.n > 0).map(([id, f]) => [id, f.due]).sort((a, b) => a[1] - b[1]);
  const dueNow = due.filter(([, t]) => t <= Date.now()).length, dueWeek = due.filter(([, t]) => t <= Date.now() + 7 * 864e5).length;
  const goal = store.get('goal', { daily: 10 });
  const todayPrac = Object.values(prog).filter(p => p.t && new Date(p.t).toISOString().slice(0, 10) === today && (p.c + p.w) > 0).length;
  const fmtMin = s => s < 3600 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1).replace('.', ',') + ' h';
  const bar = (d, t, col) => `<div class="bar"><i style="width:${t ? (d / t * 100).toFixed(1) : 0}%;background:${col}"></i></div>`;
  el.innerHTML = `<div class="stat stat4"><div><b>${cnt.dom}</b><span>Dominadas</span></div><div><b>${cnt.prac}</b><span>Practicadas</span></div><div><b>${cnt.vis}</b><span>Solo vistas</span></div><div><b>${cnt.new}</b><span>Pendientes</span></div></div>
    <p class="muted" style="font-size:12px;margin:-4px 0 10px">Total: ${U.size} conceptos del modelo ${S.sex === 'male' ? 'masculino' : 'femenino'}. <b>Abrir una ficha no cuenta como dominada</b>: hacen falta ≥ 2 respuestas con ≥ 80 % de aciertos, o una flashcard con intervalo ≥ 6 días.</p>
    <div class="stat"><div><b>${c + w ? Math.round(c / (c + w) * 100) + ' %' : '—'}</b><span>Precisión (${c + w} respuestas)</span></div><div><b>${fmtMin(tm[today] || 0)}</b><span>Estudio hoy · ${fmtMin(week)} en 7 días</span></div><div><b>${dueNow}</b><span>Repasos pendientes · ${dueWeek} esta semana</span></div></div>
    <div class="sec"><h4>Objetivo diario</h4><div class="row"><span>${todayPrac} / ${goal.daily} estructuras practicadas hoy</span><input type="number" id="goalIn" min="1" max="200" value="${goal.daily}" style="width:70px" aria-label="Objetivo diario"></div>${bar(Math.min(todayPrac, goal.daily), goal.daily, 'var(--accent)')}</div>
    <div class="sec"><h4>Dominio por sistema</h4>${SYSTEMS.filter(y => per[y.id]).map(y => `<div class="prog-row"><span>${y.name}</span>${bar(per[y.id].d, per[y.id].t, y.col)}<span class="mono muted">${per[y.id].d}/${per[y.id].t}</span></div>`).join('')}</div>
    ${REG ? `<div class="sec"><h4>Dominio por región</h4>${REGION_DEF.filter(r => perR[r[0]]).map(([id, n]) => `<div class="prog-row"><span>${n}</span>${bar(perR[id].d, perR[id].t, 'var(--accent)')}<span class="mono muted">${perR[id].d}/${perR[id].t}</span></div>`).join('')}</div>` : ''}
    <div class="sec"><h4>Temas débiles</h4>${weak.length ? weak.map(([sy, a]) => `<span class="chip">${esc(SYS[sy].name)} · ${Math.round(a * 100)} %</span>`).join(' ') : '<p class="muted">Necesitas al menos 3 respuestas en un sistema.</p>'}</div>
    <div class="sec"><h4>Errores frecuentes</h4>${errs.length ? `<div class="chips">${errs.slice(0, 15).map(([k, nw, nc]) => `<button class="chip" data-k="${k}">${esc(STRUCT[k].es)} · ${nw}✗ ${nc}✓</button>`).join('')}</div><div class="actions"><button class="btn" id="errQuiz">Examen de repaso de errores</button></div>` : '<p class="muted">Sin errores registrados.</p>'}</div>
    <div class="sec"><h4>Historial de exámenes</h4>${ex.length ? `<div class="exams">${ex.slice(0, 12).map(x => `<div><span>${new Date(x.t).toLocaleDateString('es')} · ${esc(x.scope === 'all' ? 'Acumulativo' : x.scope.startsWith('reg:') ? (REGION_DEF.find(r => r[0] === x.scope.slice(4))?.[1] || '') : x.scope === 'err' ? 'Errores' : SYS[x.scope]?.name || x.scope)}${x.nolabels ? ' · sin etiquetas' : ''}</span><b>${x.score}/${x.n}</b></div>`).join('')}</div>` : '<p class="muted">Aún no has completado ningún examen.</p>'}</div>
    <p class="muted" style="font-size:11.5px;margin-top:14px">El progreso se guarda solo en este navegador. Exporta una copia de seguridad desde el Cuaderno.</p>`;
  $$('[data-k]', el).forEach(b => b.onclick = () => select(b.dataset.k, { from: 'list' }));
  $('#goalIn', el).onchange = e => { store.set('goal', { daily: Math.max(1, Math.min(200, +e.target.value || 10)) }); renderProgress(el); };
  $('#errQuiz', el) && ($('#errQuiz', el).onclick = () => { S.study = 'quiz'; S.quiz = null; startQuiz({ type: 'mixed', scope: 'err', n: 10 }); });
}

// ---------------------------------------------------------------- cuaderno
async function renderNotebook(el) {
  const N = notes(), F = store.get('favs', []), L = store.get('lists', {}), H = store.get('hist', []); const shots = await shotsAll();
  const keyOf = b => keyForBase(b) || Object.keys(STRUCT).find(k => STRUCT[k].base === b);
  const chip = b => { const k = keyOf(b); return k ? `<button class="chip" data-k="${k}">${esc(STRUCT[k].es)}</button>` : ''; };
  el.innerHTML = `<div class="sec"><h4>Copia de seguridad</h4><p class="muted" style="font-size:12.5px">Tu progreso, notas, listas, exámenes y capturas se guardan solo en este navegador. Exporta una copia para llevarlos a otro navegador o dispositivo.</p>
      <div class="actions"><button class="btn pri" id="bkExp">Exportar copia (.json)</button><label class="btn" for="bkImp">Importar copia</label><input type="file" id="bkImp" accept="application/json,.json" hidden></div><div id="bkMsg"></div></div>
    <div class="sec"><h4>Exportar</h4><div class="actions"><button class="btn" id="exAnki">Flashcards para Anki (.csv)</button><button class="btn" id="exNotes">Mis apuntes (.md)</button></div></div>
    <div class="sec"><h4>Favoritos (${F.length})</h4>${F.length ? `<div class="chips">${F.map(chip).join('')}</div>` : '<p class="muted">Marca estructuras con ☆ en su ficha.</p>'}</div>
    <div class="sec"><h4>Listas y colecciones</h4>${Object.keys(L).length ? Object.entries(L).map(([n, bs]) => `<div class="nb-list"><b>${esc(n)}</b> <span class="muted">(${bs.length})</span> <button class="linkish" data-ql="${esc(n)}">Examinarme</button> · <button class="linkish" data-dl="${esc(n)}">Borrar lista</button><div class="chips">${bs.map(chip).join('')}</div></div>`).join('') : '<p class="muted">Crea listas con «+ Lista» en la ficha de una estructura.</p>'}</div>
    <div class="sec"><h4>Apuntes (${Object.keys(N).length})</h4>${Object.keys(N).length ? Object.entries(N).map(([b, t]) => { const k = keyOf(b); return `<div class="nb-note"><button class="linkish" data-k="${k || ''}"><b>${esc(STRUCT[k]?.es || b)}</b></button><p>${esc(t.slice(0, 280))}${t.length > 280 ? '…' : ''}</p></div>`; }).join('') : '<p class="muted">Escribe apuntes en «Mi cuaderno» dentro de la ficha de una estructura.</p>'}</div>
    <div class="sec"><h4>Capturas (${shots.length})</h4>${shots.length ? `<div class="nb-shots">${shots.map(x => `<figure><img src="${esc(x.img)}" alt="${esc(x.title)}"><figcaption>${esc(x.title)}<span><button class="linkish" data-an="${esc(x.id)}">Anotar</button> · <button class="linkish" data-sd="${esc(x.id)}">Descargar</button> · <button class="linkish" data-sx="${esc(x.id)}">Borrar</button></span></figcaption></figure>`).join('')}</div>` : '<p class="muted">Usa «Captura» en la ficha de una estructura.</p>'}</div>
    <div class="sec"><h4>Historial reciente</h4>${H.length ? `<div class="chips">${H.slice(0, 30).map(h => STRUCT[h.k] ? `<button class="chip" data-k="${esc(h.k)}">${esc(STRUCT[h.k].es)}</button>` : '').join('')}</div>` : '<p class="muted">Aún no has abierto ninguna ficha.</p>'}</div>
    <div class="sec"><h4>Privacidad</h4><p class="muted" style="font-size:12.5px">El atlas no envía tus datos a ningún servidor ni usa rastreadores. </p><div class="actions"><button class="btn" id="wipe" style="color:var(--bad)">Borrar todos mis datos locales…</button></div></div>`;
  $$('[data-k]', el).forEach(b => b.dataset.k && (b.onclick = () => select(b.dataset.k, { from: 'list' })));
  $$('[data-ql]', el).forEach(b => b.onclick = () => { S.study = 'quiz'; S.quiz = null; startQuiz({ type: 'mixed', scope: 'list:' + b.dataset.ql, n: 10 }); });
  $$('[data-dl]', el).forEach(b => b.onclick = () => { const L2 = store.get('lists', {}); delete L2[b.dataset.dl]; store.set('lists', L2); renderNotebook(el); });
  $$('[data-an]', el).forEach(b => b.onclick = () => annotateShot(b.dataset.an));
  $$('[data-sd]', el).forEach(b => b.onclick = async () => { const x = shots.find(y => y.id === b.dataset.sd); const blob = await (await fetch(x.img)).blob(); download((x.title || 'captura').replace(/[^\w\-áéíóúñ ]/gi, '').trim() + '.jpg', blob, 'image/jpeg'); });
  $$('[data-sx]', el).forEach(b => b.onclick = async () => { await shotDel(b.dataset.sx); renderNotebook(el); });
  $('#bkExp', el).onclick = async () => { let bk;try{bk=await makeBackup()}catch(e){console.warn(e);toast('No se pudieron leer todos los datos. Se canceló la exportación.');return} download(`atlas-anatomico-copia-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(bk), 'application/json'); toast('Copia de seguridad exportada'); };
  $('#bkImp', el).onchange = async e => {
    const f = e.target.files[0]; if (!f) return; const msg = $('#bkMsg', el);
    if (f.size > 60e6) { msg.innerHTML = '<div class="disclaimer">El archivo es demasiado grande.</div>'; return; }
    let obj; try { obj = JSON.parse(await f.text()); } catch { msg.innerHTML = '<div class="disclaimer">El archivo no es un JSON válido.</div>'; return; }
    const v = validateBackup(obj);
    if (!v.ok) { msg.innerHTML = `<div class="disclaimer"><span><b>No se importó.</b> ${v.errors.slice(0, 4).map(esc).join(' ')}</span></div>`; return; }
    if (!confirm(`Se actualizarán los apartados incluidos. Se conservarán las demás capturas. Tutor: ${obj.data.ai?.url || 'sin dirección importada'}. Contenido: ${Object.entries(v.summary).map(([k, n]) => n + ' ' + k).join(', ')}. ¿Continuar?`)) return;
    try { await restoreBackup(obj); } catch(e) { console.warn(e);msg.textContent='No se importó. Revisa las capturas y el espacio disponible.';return; } msg.innerHTML = '<p class="muted">Copia importada. Recargando…</p>'; setTimeout(() => location.reload(), 1600); // margen para que el navegador escriba localStorage en disco antes de recargar (con 700 ms se perdía a veces en Chromium)
  };
  $('#exAnki', el).onclick = () => {
    const bases = new Set([...Object.keys(fc).map(x => x.slice(2)), ...F, ...Object.values(L).flat()]);
    const rows = [...bases].map(b => { const k = keyOf(b); if (!k) return null; const d = info(k); const back = [d.la && `<i>${d.la}</i>`, d.en, ...((d.hy || []).map(([h, t]) => `<b>${h}:</b> ${t}`)), !d.detail && d.fn ? `<b>Función:</b> ${first(d.fn, 2)}` : '', N[b] ? `<b>Mis apuntes:</b> ${esc(N[b])}` : ''].filter(Boolean).join('<br>');
      return { front: d.es, back, tags: ['atlas3d', SYS[d.sys]?.name.replace(/\s+/g, '_')].join(' ') }; }).filter(Boolean);
    if (!rows.length) return toast('Añade flashcards, favoritos o listas primero');
    download('atlas-anatomico-flashcards-anki.csv', ankiCSV(rows), 'text/csv'); toast(`${rows.length} tarjetas exportadas`);
  };
  $('#exNotes', el).onclick = () => { const md = '# Mis apuntes — Atlas Anatómico 3D\n\n' + Object.entries(N).map(([b, t]) => { const k = keyOf(b); return `## ${STRUCT[k]?.es || b}\n*${STRUCT[k]?.la || ''}*\n\n${t}\n`; }).join('\n'); download('atlas-anatomico-apuntes.md', md, 'text/markdown'); };
  $('#wipe', el).onclick = async () => { if (!confirm('Se borrarán progreso, notas, favoritos, listas, exámenes, capturas y ajustes de este navegador. No se puede deshacer. ¿Continuar?')) return; await wipeAll(); location.reload(); };
}

// ---------------------------------------------------------------- créditos y ajustes
function aboutHTML() {
  return `<div class="dhead"><h2>Acerca del atlas</h2><button class="iconbtn" style="width:30px;height:30px" id="rclose" aria-label="Cerrar">${I.x}</button></div><div class="dbody">
    <div class="disclaimer">${I.warn}<span><b>Uso educativo.</b> Este atlas no sirve para diagnosticar ni tratar. Ante cualquier problema de salud, consulta a un profesional.</span></div>
    <div class="sec"><h4>Ajustes</h4>
      <label class="row" style="justify-content:space-between;padding:6px 0"><span>Detalle completo: cada hueso, diente, músculo, vaso y parte de órgano (≈${DCOUNT} piezas)</span><input type="checkbox" id="detailTg" ${store.get('detail', true) ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent)"></label>
      <label class="row" style="justify-content:space-between;padding:6px 0"><span>Modo ligero (móviles antiguos: modelo simplificado, sin detalle, menor resolución)</span><input type="checkbox" id="lightTg" ${S.light ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent)"></label>
      <div class="field"><span class="eyebrow">Calidad gráfica</span><div class="seg" role="radiogroup" aria-label="Calidad gráfica" id="gfxSeg">${Object.entries({auto:'Automático',ligero:'Máxima fluidez',equilibrado:'Equilibrado',alto:'Máxima nitidez'}).map(([k, l]) => `<button role="radio" data-g="${k}" aria-pressed="${(viewer.preference || '') === k}">${l}</button>`).join('')}</div>
        <small class="muted">Automático parte de Equilibrado (Fluidez con renderizado por software) y evalúa el giro. Fluidez prioriza el movimiento hasta 1,25×. Equilibrado usa fibras y reflejos hasta 1,65×. Nitidez llega a 2× con oclusión en reposo y mayor uso de memoria. El dispositivo limita la resolución.</small></div>
      ${viewer.isNull?'':diagnosticPanel}
      <div class="field"><span class="eyebrow">Tutor de IA (opcional)</span>
        <select id="aiProv">${Object.entries(AI_PROVIDERS).map(([k, l]) => `<option value="${k}" ${aiCfg().provider === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <div class="row" id="aiExtra" ${['ollama', 'openai'].includes(aiCfg().provider) ? '' : 'hidden'}><input id="aiUrl" placeholder="URL (p. ej. http://localhost:11434)" value="${esc(aiCfg().url || '')}"><input id="aiModel" placeholder="Modelo (p. ej. llama3.1)" value="${esc(aiCfg().model || '')}"></div>
        <small class="muted">Nada del atlas depende de la IA. Para Ollama, ejecútalo con <span class="mono">OLLAMA_ORIGINS=*</span> para permitir las peticiones del navegador. Algunos navegadores (Safari) bloquean conexiones a servidores locales desde páginas https: en ese caso usa la versión descargada.</small></div>
      <div class="field"><span class="eyebrow">Uso sin conexión</span><div class="actions" style="margin:4px 0"><button class="btn pri" id="dlOffline">Descargar el atlas completo (≈14 MB)</button></div>
        <small class="muted">Guarda un único archivo HTML con todos los modelos y el contenido. Ábrelo con doble clic en cualquier navegador moderno, sin conexión, sin cuenta y sin suscripción. Tu progreso de esta página no viaja dentro del archivo: usa «Exportar copia de seguridad» del Cuaderno para llevarlo.</small></div>
      <div class="actions"><button class="btn" id="themeBtn2">${I.moon}Cambiar tema claro / oscuro</button><button class="btn" id="resetProg">Borrar mi progreso</button><span id="resetConf"></span></div></div>
    <div class="sec"><h4>Cómo usarlo</h4><p>Arrastra para rotar; pellizca o usa la rueda para acercar; arrastra con dos dedos o clic derecho para desplazar. Toca una estructura para ver su ficha. Usa «Pelar capas» para retirar piel, músculo y hueso. El atlas funciona sin conexión una vez cargado (salvo el chat con IA).</p></div>
    <div class="sec"><h4>Modelos 3D y licencias</h4><p>Las estrías musculares siguen el eje principal de cada malla. Son una aproximación visual. La porosidad y los reflejos son ilustrativos.</p><p>BodyParts3D vía A Bússola MED. Svitylo incluye adaptaciones de Brain for Blender (Anderson M. Winkler), University of Dundee, OpenEar y HRA. Consulta la atribución completa incluida en el HTML.</p><p>Anatomía: <b>BodyParts3D</b> © The Database Center for Life Science (DBCLS), CC BY 4.0. Órganos femeninos: <b>Human Reference Atlas 3D Reference Organs</b>, HuBMAP, CC BY 4.0. Cuerpo femenino: <b>MakeHuman</b> (CC0). Preparación como mallas glTF separadas: <b>open-anatomy-3d</b> 0.1.0 (CC BY 4.0). Modelo detallado pieza a pieza (≈1650 conceptos FMA de BodyParts3D 4.0, simplificados por el proyecto human-atlas y empaquetados por <b>A Bússola MED</b>, CC BY 4.0). <b>≈${ZCOUNT} estructuras adicionales</b> (músculos de la cara y de la masticación, ligamentos, fascias, bolsas y vainas sinoviales, nervios, arterias y venas finas, ganglios linfáticos, circunvoluciones y surcos cerebrales, huesecillos del oído, senos paranasales…) de <b>Z-Anatomy</b> (Gauthier Kervyn, basado en BodyParts3D y otros modelos abiertos), en la versión «Svitylo 3D Anatomy Data» 1.2.0, bajo licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</p>
      <p style="margin-top:6px"><b>Modelo detallado:</b> cada pieza conserva su identificador FMA y su nombre inglés; los nombres en español se tradujeron desde la terminología anatómica y el latín sigue la Terminologia Anatomica en huesos, dientes y músculos. La versión femenina del detalle se obtuvo ajustando cada pieza a la región correspondiente del cuerpo femenino; es una aproximación (BodyParts3D procede de un varón).</p>
      <p style="margin-top:6px"><b>Cambios realizados para este atlas:</b> mallas simplificadas con meshoptimizer (≈1 millón → ≈300 000 triángulos; versión ligera ≈80 000), compresión EXT_meshopt, separación de los cartílagos costales, corrección de lateralidad y ≈50 estructuras añadidas por generación procedural aproximada (tiroides, paratiroides, pineal, hipotálamo, ganglios y conducto torácico, nervios periféricos y autónomos, médula completa, oído, olfato, ligamentos, vías biliares, uretra, pelo y embarazo). Las estructuras procedurales son esquemáticas.</p>
      <p style="margin-top:6px"><b>Integración de Z-Anatomy:</b> cada estructura se alineó con el esqueleto del atlas mediante un campo de desplazamiento interpolado a partir de 201 huesos homólogos, se descartaron las ya existentes (≈1 600, por nombre y por superposición de superficie), se simplificó con meshoptimizer y se tradujo del latín de la Terminologia Anatomica al español. La versión femenina de estas piezas es una adaptación geométrica aproximada. Estas mallas derivadas se comparten bajo la misma licencia CC BY-SA 4.0.</p>
      <p style="margin-top:6px">Licencias: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> y <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a> (piezas de Z-Anatomy). Motor 3D: Three.js (MIT); decodificador meshoptimizer (MIT).</p></div>
    <div class="sec"><h4>Privacidad y aviso legal</h4><p>El atlas no tiene cuentas, publicidad ni rastreadores y no envía tus datos a ningún servidor: el progreso, las notas y las capturas se guardan solo en este navegador (puedes exportarlos o borrarlos en Estudiar → Cuaderno). El tutor de IA es opcional y solo contacta con el servicio que tú configures. Contenido educativo: <b>no es una herramienta de diagnóstico ni está certificado ni validado por profesionales</b>. Las piezas derivadas de Z‑Anatomy se distribuyen bajo CC BY‑SA 4.0 (CompartirIgual): si redistribuyes el atlas, conserva las atribuciones y esa licencia.</p></div>
    <div class="sec"><h4>Contenido médico</h4><p>Redactado a partir de la Terminología Anatómica y de fuentes clínicas citadas en cada enfermedad (OMS, GLOBOCAN/IARC, GBD/Lancet, guías ESC, ADA, GOLD, GINA, KDIGO, AHA/ASA, Manual MSD y otras). Cifras epidemiológicas aproximadas, revisadas en noviembre de 2026.</p></div></div>`;
}
function bindAbout(R) {
  bindMonitor(R,viewer);
  $('#themeBtn2', R).onclick = () => $('#themeBtn').click();
  $('#detailTg', R).onchange = e => { store.set('detail', e.target.checked); loadModel(S.sex); toast(e.target.checked ? 'Cargando el detalle completo…' : 'Modelo simplificado por sistemas'); };
  $$('#gfxSeg button', R).forEach(b => b.onclick = () => { store.set('gfx', b.dataset.g); viewer.setProfile?.(b.dataset.g); $$('#gfxSeg button', R).forEach(x => x.setAttribute('aria-pressed', x === b)); toast('Calidad gráfica: ' + b.textContent); });
  $('#aiProv', R).onchange = e => { const c = { ...aiCfg(), provider: e.target.value }; store.set('ai', c); $('#aiExtra', R).hidden = !['ollama', 'openai'].includes(c.provider); };
  $('#aiUrl', R).onchange = e => store.set('ai', { ...aiCfg(), url: e.target.value.trim() });
  $('#aiModel', R).onchange = e => store.set('ai', { ...aiCfg(), model: e.target.value.trim() });
  $('#dlOffline', R).onclick = () => downloadOffline();
  $('#lightTg', R).onchange = e => { S.light = e.target.checked; store.set('light', S.light); viewer.light=S.light;viewer.setProfile?.(store.get('gfx','auto'));loadModel(S.sex); };
  $('#resetProg', R).onclick = () => { const c = $('#resetConf', R); c.innerHTML = ' <button class="btn" id="resetYes" style="border-color:var(--bad);color:var(--bad)">Confirmar borrado</button>'; $('#resetYes', R).onclick = () => { for (const k in prog) delete prog[k]; for (const k in fc) delete fc[k]; saveProg(); c.textContent = ' Progreso borrado.'; }; };
}

// ---------------------------------------------------------------- juegos
const games = createGames({ viewer, STRUCT, info, presentKeys, reveal, mark, toast, store, esc, $, $$, shuffle, pick, isMobile, closeLeft, I, SYSTEMS,
  rerender: () => renderLeft(), refreshLabels: () => refreshLabels(), openLeft: () => { S.leftOpen = true; renderLeft(); } });

// ---------------------------------------------------------------- laboratorio (fase 6)
const labs = createLabs({ viewer, STRUCT, toast, store, esc, $, $$, mark,
  openPregnancy: () => { const go = () => { labs.stop(); S.mode = 'explore'; S.leftTab = 'layers'; S.leftOpen = true; if (!viewer.state.pregnancy.on) setPreg(true); renderLeft(); };
    if (S.sex !== 'female') { switchSex('female'); toast('Cargando el modelo femenino…'); const t0 = Date.now(); const iv = setInterval(() => { if (viewer.S.has('uterus') || Date.now() - t0 > 15000) { clearInterval(iv); go(); } }, 300); } else go(); } });

// ---------------------------------------------------------------- arranque
let wasMobile = isMobile(); window.addEventListener('resize', () => { const m = isMobile(); if (m !== wasMobile) { wasMobile = m; if (m) { S.leftOpen = false; } renderLeft(); if (S.rightOpen) renderRight(); } });
// ---------------------------------------------------------------- descarga para uso sin conexión
// Reconstruye el HTML autocontenido a partir de lo que ya está en esta página (estilos, modelos embebidos y código),
// así funciona igual desde el artefacto publicado que desde el archivo local.
function offlineHTML() {
  const css = [...document.querySelectorAll('style')].map(x => x.textContent).find(t => t.includes('--accent')) || '';
  const glbs = [...document.querySelectorAll('script[id^="glb-"]')].map(x => `<script type="text/plain" id="${esc(x.id)}">${x.textContent.trim()}</` + 'script>').join('\n');
  const js = [...document.querySelectorAll('script:not([type]),script[type="text/javascript"]')].map(x => x.textContent).find(t => t.includes('atlas3d.')) || '';
  if (!css || !js || glbs.length < 1e6) return null;
  const notices=[...document.head.childNodes,...document.body.childNodes].filter(n=>n.nodeType===8&&/svitylo|BodyParts3D|open-anatomy/i.test(n.data));
  const credit = notices.map(n=>'<!--'+n.data+'-->').join('\n')||'<!-- Atlas Anatómico 3D. Modelos: BodyParts3D © DBCLS (CC BY 4.0); HRA 3D Reference Organs, HuBMAP (CC BY 4.0); MakeHuman (CC0); open-anatomy-3d (CC BY 4.0); Z-Anatomy (CC BY-SA 4.0). Three.js, meshoptimizer, fflate: MIT. -->';
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Atlas Anatómico 3D</title><style>${css}</style></head><body>${credit}\n${glbs}\n<script>${js.replace(/<\/script/gi, '<\\/script')}</` + 'script></body></html>';
}
async function downloadOffline() {
  let html = offlineHTML();
  if (!html && PACKS_URL) { try { toast('Descargando el atlas completo…'); const r = await fetch('atlas-anatomico-3d-standalone.html'); if (r.ok) html = await r.blob(); } catch (e) { console.warn("Descarga sin conexión",e); } }
  if (!html) return toast('No se pudo preparar el archivo en esta página');
  toast('Preparando el atlas completo para uso sin conexión…');
  download('atlas-anatomico-3d.html', html, 'text/html').then(r => toast(r === 'declined' ? 'Descarga cancelada' : 'Atlas guardado: ábrelo con doble clic, sin conexión'));
}
window.atlas.offlineHTML = offlineHTML;
const inClaude = () => !!window.claude?.use || /claude\.ai|claudeusercontent/.test(location.hostname + document.referrer);
function offlineDialog() {
  const w = document.createElement('div'); w.id = 'welcome'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Usar sin conexión');
  w.innerHTML = `<div class="wcard" style="text-align:left">${I.logo}<h2 style="text-align:center">Usar sin conexión</h2>
    <p class="sub" style="text-align:center">El atlas completo cabe en un solo archivo (≈14 MB) con todos los modelos y el contenido.</p>
    <ul><li><div class="wi">${I.offline}</div><div><b>1. Guárdalo</b><span>Pulsa el botón de abajo y acepta la descarga.</span></div></li>
    <li><div class="wi">${I.focusm}</div><div><b>2. Ábrelo cuando quieras</b><span>En computadora: doble clic en el archivo. En iPhone/iPad: ábrelo desde la app Archivos (Safari). Funciona sin internet, sin cuenta y sin suscripción.</span></div></li>
    <li><div class="wi">${I.book}</div><div><b>3. Lleva tu progreso</b><span>El progreso no viaja dentro del archivo: expórtalo en Estudiar → Cuaderno → Exportar copia, e impórtalo en el archivo descargado.</span></div></li></ul>
    ${inClaude() ? '<p class="muted" style="font-size:12.5px">Este enlace de claude.ai siempre necesita internet para abrirse (lo sirve la plataforma). Una vez abierto, el atlas no usa la red; para usarlo sin conexión en el futuro, usa el archivo guardado.</p>' : '<p class="muted" style="font-size:12.5px">Ya estás usando una copia que funciona sin conexión. Puedes guardar otra copia para otro dispositivo.</p>'}
    <button class="btn pri" id="offGo">Guardar el atlas (≈14 MB)</button><button class="btn ghost" id="offX" style="width:100%;margin-top:8px">Cerrar</button></div>`;
  document.body.appendChild(w);
  const close = () => { w.hidden = true; w.innerHTML = ''; };
  $('#offX', w).onclick = close; w.addEventListener('click', e => { if (e.target === w) close(); });
  $('#offGo', w).onclick = () => { close(); downloadOffline(); };
}
$('#offBtn').onclick = offlineDialog;

// ---------------------------------------------------------------- tiempo de estudio (local)
{ let lastAct = Date.now(); ['pointerdown', 'keydown', 'wheel'].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true }));
  setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - lastAct < 120000) { const t = store.get('studyTime', {}); const d = new Date().toISOString().slice(0, 10); t[d] = (t[d] || 0) + 30; store.set('studyTime', t); } }, 30000); }

// ---------------------------------------------------------------- deshacer / rehacer
var HIST = { u: [], r: [] };
function pushHist() { if (viewer.isNull) return; HIST.u.push(viewer.captureState()); if (HIST.u.length > 60) HIST.u.shift(); HIST.r.length = 0; syncHistBtns(); }
function undo() { if (!HIST.u.length) return toast('Nada que deshacer'); HIST.r.push(viewer.captureState()); viewer.restoreState(HIST.u.pop()); afterStateChange(); }
function redo() { if (!HIST.r.length) return toast('Nada que rehacer'); HIST.u.push(viewer.captureState()); viewer.restoreState(HIST.r.pop()); afterStateChange(); }
function syncHistBtns() { const u = $('#tools [data-t=undo]'), r = $('#tools [data-t=redo]'); if (u) u.disabled = !HIST.u.length; if (r) r.disabled = !HIST.r.length; }
function afterStateChange() { S.multi = new Set(viewer.state.multi); renderMulti(); renderRegionChip(); refreshLabels(); if (S.leftOpen) renderLeft(); syncHistBtns(); $('#tools [data-t=cut]')?.setAttribute('aria-pressed', !!viewer.state.clip.axis); }
// las acciones existentes que pasan por apply() quedan registradas
{ const ap = apply; window.__apply = ap; }

// ---------------------------------------------------------------- multiselección
S.multi = new Set();
function toggleMulti(k) { pushHist(); S.multi.has(k) ? S.multi.delete(k) : S.multi.add(k); viewer.setMulti([...S.multi]); renderMulti(); }
function renderMulti() {
  const el = $('#multibar'); const n = S.multi.size;
  if (!n && !S.multiMode) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<span><b>${n}</b> seleccionada${n === 1 ? '' : 's'}</span>${n ? `<button class="btn" data-m="iso">Aislar</button><button class="btn" data-m="hide">Ocultar</button><button class="btn" data-m="ghost">Transparentar</button><button class="btn" data-m="show">Opacas</button><button class="btn" data-m="clear">Limpiar</button>` : '<span class="muted">Toca estructuras para añadirlas</span>'}`;
  $$('[data-m]', el).forEach(b => b.onclick = () => {
    const ks = [...S.multi]; const m = b.dataset.m; if (m !== 'clear') pushHist();
    if (m === 'iso') viewer.isolate(ks); if (m === 'hide') { ks.forEach(k => viewer.state.hidden.add(k)); viewer.applyAll(); }
    if (m === 'ghost') { ks.forEach(k => viewer.state.opacity[k] = 0.25); viewer.applyAll(); } if (m === 'show') { ks.forEach(k => delete viewer.state.opacity[k]); viewer.applyAll(); }
    if (m === 'clear') { S.multi.clear(); viewer.setMulti([]); } refreshLabels(); renderMulti();
  });
}

// ---------------------------------------------------------------- regiones (asignación geométrica con referencias óseas del modelo cargado)
const REGION_DEF = [
  ['cabeza', 'Cabeza y cuello'], ['torax', 'Tórax'], ['abdomen', 'Abdomen'], ['pelvis', 'Pelvis y periné'],
  ['espalda', 'Espalda y columna'], ['msup', 'Miembros superiores'], ['minf', 'Miembros inferiores'], ['todo', 'Cuerpo completo'],
];
const SUBREGIONS=[['cuello','Cuello'],['craneal','Cabeza'],['mano','Mano'],['pie','Pie']];
const ALL_REGIONS=[...REGION_DEF,...SUBREGIONS];
setCatalog(STRUCT,DIS,SYS,ALL_REGIONS);
applyPendingRestore().catch(e=>{console.warn('Restauración pendiente',e);toast('Comprueba el almacenamiento del navegador.')});
const BACK_RE = /spine|vertebr|spinal|sacr|cocc|intervertebral|trapez|latissimus|rhomboid|erector|iliocostal|longissim|spinalis|semispinal|multifid|rotatores|interspinal|intertransvers|levatores costarum|serratus posterior|splenius|thoracolumbar|back_muscles|suboccipital|nuchal|supraspinous|interspinous|flav|posterior longitudinal/i;
function computeRegions() {
  const box = k => { const s = viewer.S.get(k); return s?.mesh ? s.mesh.geometry.boundingBox : null; };
  const cl = [box('clavicle_l'), box('clavicle_r')].filter(Boolean), pel = box('pelvis'), lum = box('spine_lumbar'), rib = [box('ribs_l'), box('ribs_r')].filter(Boolean);
  if (!cl.length || !pel || !lum) return null;
  const neckY = Math.max(...cl.map(b => b.max.y)) + 0.005, thorY = lum.max.y, crestY = pel.max.y, pelLow = pel.min.y;
  const armX = Math.max(...rib.map(b => Math.max(Math.abs(b.min.x), Math.abs(b.max.x)))) + 0.012;
  const R = Object.fromEntries(ALL_REGIONS.map(([id]) => [id, new Set()]));
  for (const [k, s] of viewer.S) {
    if (!s.mesh || k === 'skin' || k.startsWith('preg_') || s.replaced) continue;
    const t = STRUCT[k]; if (!t) continue;
    const b = s.mesh.geometry.boundingBox; const c = b.getCenter(new (b.min.constructor)()); const ax = Math.abs(c.x);
    R.todo.add(k);
    const jaw=box('mandible')?.min.y??neckY+.08;
    if(c.y>neckY&&ax<armX)R[c.y<jaw?'cuello':'craneal'].add(k);
    if(ax>armX&&c.y<.9&&c.y>.59)R.mano.add(k);
    if(c.y<.105)R.pie.add(k);
    if (BACK_RE.test(t.en || '') || BACK_RE.test(t.group || '') || BACK_RE.test(k)) R.espalda.add(k);
    if (c.y > neckY && ax < armX) R.cabeza.add(k);
    else if (ax > armX) R.msup.add(k);
    else if (c.y < pelLow - 0.01 || (c.y < pelLow + 0.06 && ax > 0.075)) R.minf.add(k);
    else if (c.y < crestY - 0.04) R.pelvis.add(k);
    else if (c.y < thorY) R.abdomen.add(k);
    else R.torax.add(k);
  }
  return { R, refs: { neckY, thorY, crestY, pelLow, armX } };
}
let REG = null; const THUMBS = {};
function regionKeys(id) { if (!REG) REG = computeRegions(); return REG ? [...REG.R[id]] : []; }
function catalogFilter(keys) {
  const f = S.catf || (S.catf = { sys: 'all', depth: 'all', detail: false });
  return keys.filter(k => { const t = STRUCT[k]; const s = viewer.S.get(k); if (!t || !s) return false;
    if(f.side&&f.side!=='all'&&t.side!==f.side)return false;
    if (f.sys !== 'all' && t.sys !== f.sys) return false; if (f.depth !== 'all' && String(Math.min(3, t.layer)) !== f.depth) return false; if (f.detail && !t.detail) return false; return true; });
}
function openCatalog() {
  if (viewer.isNull) return toast('El catálogo 3D necesita WebGL');
  closePop(); REG = computeRegions(); if (!REG) return toast('Espera a que termine de cargar el modelo');
  let el = $('#catalog'); if (!el) { el = document.createElement('div'); el.id = 'catalog'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Regiones del cuerpo'); $('#main').appendChild(el); }
  const f = S.catf || (S.catf = { sys: 'all', depth: 'all', detail: false });
  el.hidden = false;
  el.innerHTML = `<div class="cat-head"><div><h2>Explorar por regiones</h2><p class="muted">Modelo ${S.sex === 'male' ? 'masculino' : 'femenino'} · ${viewer.detailLoaded ? 'detalle completo' : 'modelo base'} · miniaturas generadas a partir del propio modelo</p></div><button class="iconbtn" id="catx" aria-label="Cerrar">${I.x}</button></div>
    <div class="cat-filters">
      <label>Sistema <select id="cfsys"><option value="all">Todos</option>${SYSTEMS.filter(y => y.id !== 'emb').map(y => `<option value="${y.id}" ${f.sys === y.id ? 'selected' : ''}>${y.name}</option>`).join('')}</select></label>
      <label>Lado <select id="cfside">${[['all','Ambos y centrales'],['l','Izquierdo'],['r','Derecho']].map(([k,n])=>`<option value="${k}" ${k===f.side?'selected':''}>${n}</option>`).join('')}</select></label>
      <label>Profundidad <select id="cfdep"><option value="all">Todas</option>${['Superficial (piel)', 'Músculo', 'Hueso y articulaciones', 'Órganos y vísceras'].map((n, i) => `<option value="${i}" ${f.depth === String(i) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="row"><input type="checkbox" id="cfdet" ${f.detail ? 'checked' : ''}> Solo geometría detallada</label>
      <div class="seg" role="group" aria-label="Sexo"><button data-sx="male" aria-pressed="${S.sex === 'male'}">Hombre</button><button data-sx="female" aria-pressed="${S.sex === 'female'}">Mujer</button></div>
    </div>
    <div class="chips subregions">${SUBREGIONS.map(([k,n])=>`<button class="chip" data-r="${k}" ${catalogFilter(regionKeys(k)).length?'':'disabled'}>${n}</button>`).join('')}</div>
    <div class="cat-grid">${REGION_DEF.map(([id, name]) => { const n = catalogFilter(regionKeys(id)).length; return `<button class="cat-card" data-r="${id}" ${n ? '' : 'disabled'}><div class="cat-img" id="th-${id}">${THUMBS[S.sex + id] ? `<img src="${THUMBS[S.sex + id]}" alt="">` : '<span class="muted">…</span>'}</div><b>${name}</b><small>${n} estructuras</small></button>`; }).join('')}</div>
    <p class="muted cat-note">La pertenencia a cada región se calcula a partir de la posición de cada pieza respecto a referencias óseas del modelo (clavículas, columna lumbar, pelvis y parrilla costal). Es una aproximación topográfica: las estructuras que cruzan límites se asignan por su centro.</p>`;
  $('#catx', el).onclick = () => { el.hidden = true; };
  $('#cfsys', el).onchange = e => { f.sys = e.target.value; openCatalog(); };
  $('#cfside',el).onchange=e=>{f.side=e.target.value;openCatalog()};
  $('#cfdep', el).onchange = e => { f.depth = e.target.value; openCatalog(); };
  $('#cfdet', el).onchange = e => { f.detail = e.target.checked; openCatalog(); };
  $$('[data-sx]', el).forEach(b => b.onclick = () => { el.hidden = true; switchSex(b.dataset.sx); });
  $$('[data-r]', el).forEach(b => b.onclick = () => { el.hidden = true; openRegion(b.dataset.r); });
  // miniaturas reales (se generan una vez por sexo y región, de forma escalonada para no bloquear)
  const generation=S.catalogGeneration=(S.catalogGeneration||0)+1;
  const todo = REGION_DEF.map(([id]) => id).filter(id => !THUMBS[S.sex + id]);
  const step = () => { const id = todo.shift(); if (!id || el.hidden||generation!==S.catalogGeneration) return; const ks = regionKeys(id).filter(k => { const s = viewer.S.get(k); return s && STRUCT[k]?.layer >= 1; });
    THUMBS[S.sex + id] = viewer.thumbnail(ks.length ? ks : regionKeys(id)); const t = $('#th-' + id, el); if (t && THUMBS[S.sex + id]) t.innerHTML = `<img src="${THUMBS[S.sex + id]}" alt="Miniatura de ${REGION_DEF.find(r => r[0] === id)[1]}">`; setTimeout(step, 30); };
  setTimeout(step, 60);
}
function openRegion(id) {
  pushHist(); const ks = catalogFilter(regionKeys(id)); const f = S.catf;
  if (f.sys !== 'all') for (const y of SYSTEMS) viewer.state.sysOn[y.id] = y.id === f.sys || y.id === 'teg' && f.sys === 'teg';
  if (f.depth !== 'all') viewer.state.peel = Math.min(2.85, +f.depth);
  viewer.state.detailOnly = !!f.detail;
  S.region = id === 'todo' ? null : id; viewer.setRegion(id === 'todo' && (!f.side||f.side==='all') ? null : ks);
  if (id !== 'todo') viewer.focusKeys(ks.filter(k => viewer.S.get(k)?.vis)); else viewer.view('anterior');
  renderRegionChip(); refreshLabels(); if (S.leftOpen) renderLeft();
}
function renderRegionChip() {
  const el = $('#regionchip'); const st = viewer.state;
  if (!st.region && !st.detailOnly) { el.hidden = true; return; }
  const name = st.region ? (ALL_REGIONS.find(r => r[0] === S.region)?.[1] || 'Región') : 'Cuerpo completo';
  el.hidden = false; el.innerHTML = `<span>${esc(name)}${st.detailOnly ? ' · solo detalle' : ''}</span><button aria-label="Salir de la región" id="rgx">${I.x}</button>`;
  $('#rgx', el).onclick = () => { pushHist(); S.region = null; viewer.state.detailOnly = false; viewer.setRegion(null); renderRegionChip(); refreshLabels(); viewer.view('anterior'); };
}

// ---------------------------------------------------------------- pantalla completa y modo concentración
function toggleFullscreen() {
  const d = document; const el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else if (el.requestFullscreen || el.webkitRequestFullscreen) (el.requestFullscreen || el.webkitRequestFullscreen).call(el).catch?.(() => setFocusMode(true));
  else { toast('Este navegador no permite pantalla completa: se activa el modo concentración'); setFocusMode(true); }
}
function setFocusMode(on) {
  document.documentElement.classList.toggle('focusmode', on); $('#exitfocus').hidden = !on;
  if (on) { closeRight(); if (S.leftOpen) closeLeft(); closePop(); } viewer.setInsets(0, 0); setTimeout(() => viewer.resize(), 50);
}
$('#exitfocus').onclick = () => setFocusMode(false);

// ---------------------------------------------------------------- experiencia: selector de capas, pista, bienvenida, ⌘K
try {
  const gl = viewer.renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const rn = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
  const soft = /swiftshader|llvmpipe|software|basic render/i.test(rn);
  if (soft || S.light) document.documentElement.classList.add('noblur');
  viewer.software=soft;viewer.setProfile?.(store.get('gfx','auto'));
} catch(e){if(!viewer.isNull)console.warn(e)}
const PEELS = [0, 1, 2, 2.85];
function syncLayerbar() {
  const p = viewer.state.peel; let best = 0; PEELS.forEach((v, i) => { if (Math.abs(v - p) < Math.abs(PEELS[best] - p)) best = i; });
  $$('#layerbar button').forEach((b, i) => b.setAttribute('aria-pressed', i === best ? 'true' : 'false'));
  const r = $('#peel'); if (r && document.activeElement !== r) r.value = p;
}
$$('#layerbar button').forEach(b => b.onclick = () => {
  pushHist(); const v = +b.dataset.peel; const st = viewer.state;
  // un toque = ver esa capa (se reactivan los sistemas por si se habían apagado)
  if (v === 0) for (const s of SYSTEMS) if (s.id !== 'emb' && s.id !== 'art') st.sysOn[s.id] = true;
  viewer.setPeel(v);refreshLabels(); hideHint(); if (!isMobile() && S.leftOpen && S.leftTab === 'layers') renderLeft();
});
{ const aa = viewer.applyAll.bind(viewer); viewer.applyAll = (...a) => { aa(...a); syncLayerbar(); }; }
function hideHint() { const h = $('#hint'); if (h && !h.hidden) { h.style.transition = 'opacity .3s'; h.style.opacity = 0; setTimeout(() => { h.hidden = true; }, 300); } store.set('hinted', true); }
if (!store.get('hinted', false)) setTimeout(() => { if (!S.selected) $('#hint').hidden = false; }, 2500);
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
  if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
  if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (e.key === 'f' || e.key === 'F') { setFocusMode(!document.documentElement.classList.contains('focusmode')); return; }
    if (e.key === 'r' || e.key === 'R') { openCatalog(); return; }
    if (e.key === 'Escape') { if (document.documentElement.classList.contains('focusmode')) setFocusMode(false); const c = $('#catalog'); if (c && !c.hidden) c.hidden = true; }
  }
  if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || ''))) { e.preventDefault(); $('#q').focus(); $('#q').select(); }
  if (e.key === 'Escape' && document.activeElement === $('#q')) $('#q').blur();
});
if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) { const k = $('.search kbd'); if (k) k.textContent = 'Ctrl K'; }
function welcome() {
  if (store.get('welcomed', false) || document.getElementById('welcome')) return;
  const w = document.createElement('div'); w.id = 'welcome'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Bienvenida');
  w.innerHTML = `<div class="wcard">${I.logo}<h2>CORPUS 3D</h2><p class="sub">Más de 3.000 estructuras del cuerpo humano, en 3D.</p>
    <ul><li><div class="wi">${I.views}</div><div><b>Gira y acerca</b><span>Arrastra para girar. Pellizca o usa la rueda para acercar.</span></div></li>
    <li><div class="wi">${I.tag}</div><div><b>Toca para aprender</b><span>Toca dos veces para enfocar o mantén pulsado para abrir la ficha.</span></div></li>
    <li><div class="wi">${I.layers}</div><div><b>Elige la capa</b><span>Piel, músculos, huesos u órganos con un solo toque.</span></div></li></ul>
    <button class="btn pri" id="wgo">Comenzar</button></div>`;
  document.body.appendChild(w);
  const close = () => { store.set('welcomed', true); w.style.transition = 'opacity .25s'; w.style.opacity = 0; setTimeout(() => { w.hidden = true; }, 250); };
  $('#wgo', w).onclick = close; w.addEventListener('click', e => { if (e.target === w) close(); }); $('#wgo', w).focus();
}
renderLeft();
loadModel(S.sex).then(()=>{syncLayerbar();if(!viewer.isNull&&!window.__atlasLoaded)return;welcome()});
