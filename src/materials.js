// CORPUS 3D · materiales por tejido (procedurales, sin texturas externas: funcionan sin conexión).
// Cada pieza se clasifica en un tejido por su tipo (BodyParts3D / Z-Anatomy) y su nombre inglés.
// Los parámetros son aproximaciones visuales plausibles (rugosidad, brillo húmedo, terciopelo) y NO datos ópticos medidos.
// Microdetalle por sombreador (se atenúa con la distancia, sin parpadeo):
//  · variación sutil de tono (ruido 3D de baja frecuencia) — no representa ninguna estructura concreta;
//  · fibras musculares a lo largo del eje principal de cada pieza (aproximación ya existente);
//  · porosidad ósea fina (relieve aleatorio de ~1 mm);
//  · iris con estrías radiales y borde pupilar (patrón genérico, no el de una persona);
//  · oclusión de cavidades por vértice (calculada de la propia malla al cargar).
import * as THREE from 'three';

export const MICRO = { value: 1 };   // microdetalle (0 en el perfil Ligero)
export const FIBERU = { value: 1 };  // fibras musculares

const EYE = /eye_[lr]/;
export function tissueOf(m) {
  const en = (m.en || '').toLowerCase(), k = m.kind, g = m.group || '';
  if (EYE.test(g) || /cornea|sclera|vitreous|anterior chamber|optic part of .*retina/.test(en)) {
    if (/cornea/.test(en)) return 'cornea'; if (/anterior chamber/.test(en)) return 'aqueous'; if (/vitreous/.test(en)) return 'vitreous';
    if (/suspensory ligament/.test(en)) return 'ligament'; if (/\blens\b/.test(en)) return 'lens'; if (/iris/.test(en)) return 'iris';
    if (/sclera/.test(en)) return 'sclera'; if (/choroid/.test(en)) return 'choroid'; if (/retina/.test(en)) return 'retina';
  }
  if(k==='nerve'&&/gangli/.test(en))return 'ganglion';
  if(!['artery','vein','nerve','bone'].includes(k)){
    if(/dura mater|arachnoid mater|pia mater/.test(en))return 'meninges';
    if(/cerebell/.test(en)&&m.sys==='snc')return 'cerebellum';
    if(/brainstem|brain stem|medulla oblongata|^pons\\b|midbrain/.test(en)&&m.sys==='snc')return 'brainstem';
    if(/spinal cord/.test(en))return 'cord';
    if(/adipose|fat pad/.test(en))return 'fat';
    if(m.sys==='cv'&&/valve|cusp|leaflet|chorda/.test(en))return 'valve';
    if(m.sys==='cv'&&/heart|ventricle|atrium|myocard|papillary|auricle|cardiac/.test(en))return 'myocardium';
    if(/urinary bladder/.test(en))return 'bladder';
    if(/pancrea/.test(en))return 'pancreas';
    if(/stomach|gastric fundus/.test(en))return 'stomach';
  }
  if (k === 'muscle') return /myocard|ventric|atri(um|al)|papillary|trabecul|heart|cardiac/.test(en) ? 'myocardium' : 'muscle';
  if (k === 'fascia') return /aponeuros|tendon|tendin|retinacul|iliotibial|galea|epicranial|central tendon/.test(en) ? 'tendon' : 'fascia';
  if (k === 'ligament') return 'ligament'; if (k === 'bursa') return 'bursa'; if (k === 'lymph') return 'lymph';
  if (k === 'bone') return /sinus|cells/.test(en) ? 'sinus' : 'bone';
  if (k === 'tooth') return 'tooth'; if (k === 'cartilage' || k === 'disk') return 'cartilage';
  if (k === 'artery') return 'artery'; if (k === 'vein') return 'vein'; if (k === 'nerve') return 'nerve'; if (k === 'brain') return 'brain';
  if (k === 'organ') {
    if (/lung|bronch|pleura/.test(en)) return 'lung'; if (/liver|hepatic segment|segment .* of liver|lobe of liver/.test(en)) return 'liver';
    if (/stomach|intestin|colon|duoden|jejun|ileum|cecum|caecum|rect|esophag|oesophag|appendix|sigmoid/.test(en)) return 'gut';
    if (/kidney|renal/.test(en)) return 'kidney'; if (/spleen/.test(en)) return 'spleen';
    if (/gland|thyroid|pancrea|adrenal|suprarenal|prostat|parotid|thymus|hypophys|pituitar/.test(en)) return 'gland';
    if (/valve|cusp|leaflet|chorda/.test(en)) return 'valve'; if (/cartilage/.test(en)) return 'cartilage';
    return 'organ';
  }
  // modelo base (sin tipo): por sistema
  return { esq: 'bone', mus: 'muscle', snc: 'brain', snp: 'nerve', sna: 'nerve', teg: 'skin', lin: 'lymph', art: 'ligament', resp: 'lung', sen: 'organ' }[m.sys]
    || (m.sys === 'cv' ? ((new THREE.Color(m.col || '#c33')).b > (new THREE.Color(m.col || '#c33')).r ? 'vein' : 'artery') : 'organ');
}

// r: rugosidad · s: intensidad especular · cc/ccr: capa húmeda (clearcoat) · sh/shc/shr: terciopelo (sheen)
// va/vf: amplitud/frecuencia de la variación de tono · col/op: color y opacidad propios (ojo) · fx: efecto extra del sombreador
export const TISSUE = {
  ganglion:{r:.58,s:.28,col:'#e1ae53',va:.06,vf:50},
  meninges:{r:.49,s:.32,col:'#ddc6bd',va:.05,vf:28},
  cerebellum:{r:.62,s:.28,col:'#d9998a',va:.06,vf:28},
  brainstem:{r:.61,s:.32,col:'#dfa689',va:.06,vf:28},
  cord:{r:.52,s:.31,col:'#ebd5b0',va:.06,vf:28},
  fat:{r:.69,s:.29,col:'#dfb764',va:.08,vf:38},
  stomach:{r:.49,s:.39,col:'#cd887c',va:.08,vf:30},
  pancreas:{r:.62,s:.32,col:'#e1b173',va:.11,vf:38},
  bladder:{r:.42,s:.42,col:'#d09e92',va:.06,vf:38},
  muscle: { r: 0.69, s: 0.28, sh: 0.16, shc: '#ffd3c8', shr: 0.55, va: 0.11, vf: 32, fx: 'fiber' },
  myocardium: { col:"#a84440", r: 0.61, s: 0.3, cc: 0.09, ccr: 0.35, va: 0.08, vf: 38 },
  tendon: { col:"#f0e4ce", r: 0.48, s: 0.6, cc: 0.35, ccr: 0.28, sh: 0.5, shc: '#ffffff', shr: 0.4, va: 0.05, vf: 60 },
  fascia: { col:"#d7bba1", r: 0.55, s: 0.5, cc: 0.25, ccr: 0.38, va: 0.05, vf: 45 },
  ligament: { r: 0.36, s: 0.55, cc: 0.3, ccr: 0.32, va: 0.05, vf: 50 },
  bursa: { r: 0.3, s: 0.55, cc: 0.5, ccr: 0.25, va: 0.03, vf: 40 },
  bone: { col:"#ead8b9", r: 0.84, s: 0.32, va: 0.08, vf: 16, fx: 'pore' },
  sinus: { r: 0.6, s: 0.4, va: 0.03, vf: 20 },
  tooth: { r: 0.22, s: 0.7, cc: 0.6, ccr: 0.12, va: 0.03, vf: 60 },
  cartilage: { col:"#a7ceca", r: 0.48, s: 0.6, cc: 0.45, ccr: 0.22, va: 0.04, vf: 40 },
  artery: { r: 0.32, s: 0.55, cc: 0.5, ccr: 0.22, va: 0.05, vf: 30 },
  vein: { r: 0.34, s: 0.55, cc: 0.5, ccr: 0.22, va: 0.05, vf: 30 },
  nerve: { r: 0.45, s: 0.45, sh: 0.4, shc: '#fff3d0', shr: 0.5, va: 0.06, vf: 50 },
  brain: { r: 0.52, s: 0.42, cc: 0.2, ccr: 0.45, va: 0.06, vf: 28 },
  lung: { r: 0.62, s: 0.35, va: 0.14, vf: 70 },
  liver: { r: 0.28, s: 0.55, cc: 0.55, ccr: 0.2, va: 0.06, vf: 25 },
  gut: { r: 0.32, s: 0.5, cc: 0.55, ccr: 0.22, va: 0.07, vf: 30 },
  kidney: { r: 0.32, s: 0.5, cc: 0.45, ccr: 0.25, va: 0.06, vf: 30 },
  spleen: { r: 0.32, s: 0.5, cc: 0.45, ccr: 0.25, va: 0.06, vf: 30 },
  gland: { r: 0.42, s: 0.45, cc: 0.3, ccr: 0.35, va: 0.09, vf: 55 },
  valve: { col:"#efc7a9", r: 0.3, s: 0.55, cc: 0.4, ccr: 0.25, va: 0.04, vf: 40 },
  organ: { r: 0.38, s: 0.5, cc: 0.4, ccr: 0.3, va: 0.07, vf: 30 },
  skin: { r: 0.58, s: 0.38, sh: 0.25, shc: '#ffe8dc', shr: 0.6, va: 0.05, vf: 9 },
  lymph: { r: 0.4, s: 0.45, cc: 0.3, ccr: 0.3, va: 0.05, vf: 40 },
  // ojo: colores educativos (BodyParts3D los trae casi blancos); medios transparentes con opacidad baja
  cornea: { col: '#eaf4ff', op: 0.16, r: 0.04, s: 1, cc: 1, ccr: 0.02, va: 0, vf: 1 },
  aqueous: { col: '#dcecff', op: 0.07, r: 0.05, s: 0.8, va: 0, vf: 1 },
  lens: { col: '#f2e4bd', op: 0.42, r: 0.06, s: 0.9, cc: 1, ccr: 0.04, va: 0, vf: 1 },
  vitreous: { col: '#e6eff2', op: 0.12, r: 0.1, s: 0.6, va: 0, vf: 1 },
  iris: { col: '#6a4a2c', r: 0.55, s: 0.4, va: 0.04, vf: 80, fx: 'iris' },
  sclera: { col: '#f2eee5', r: 0.38, s: 0.5, cc: 0.4, ccr: 0.18, va: 0.03, vf: 40 },
  choroid: { col: '#4b2a26', r: 0.62, s: 0.3, va: 0.06, vf: 60 },
  retina: { col: '#d9825a', r: 0.45, s: 0.45, cc: 0.3, ccr: 0.3, va: 0.06, vf: 50 },
};

const NOISE = `
float h3(vec3 p){ p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
// parche del sombreador estándar/físico: atributo «fiber» (xyz = eje de fibra o coordenadas polares del iris, w = oclusión de cavidades)
export function patchMaterial(mat, T, aux) {
  const fx = T.fx || '';
  mat.onBeforeCompile = sh => {
    sh.uniforms.uMicro = MICRO; sh.uniforms.uFiber = FIBERU;
    let vs = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vPosW;\n${aux ? 'attribute vec4 fiber;\nvarying vec4 vAux;\nvarying vec3 vFibW;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvPosW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n${aux ? 'vAux = fiber; vFibW = mat3(modelMatrix) * fiber.xyz;' : ''}`);
    let fs = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uMicro; uniform float uFiber;\nvarying vec3 vPosW;\n${aux ? 'varying vec4 vAux;\nvarying vec3 vFibW;' : ''}\n${NOISE}`);
    // color: variación de tono, oclusión de cavidades, iris, poros
    let col = `#include <color_fragment>
  if (uMicro > 0.0) {
    float nv = vnoise(vPosW * ${T.vf.toFixed(1)}) * 0.65 + vnoise(vPosW * ${(T.vf * 2.7).toFixed(1)}) * 0.35;
    diffuseColor.rgb *= 1.0 + ${(T.va || 0).toFixed(3)} * (nv - 0.5) * 2.0;
  }`;
    if (aux) col += `\n  diffuseColor.rgb *= mix(1.0, vAux.w, 0.9 * step(0.001, vAux.w));`;
    if (fx === 'iris' && aux) col += `
  { float r = vAux.x, th = vAux.y;
    float streak = 0.5 + 0.5 * sin(th * 46.0 + 3.0 * vnoise(vec3(th * 6.0, r * 8.0, 0.0)));
    float crypt = smoothstep(0.55, 0.85, vnoise(vec3(th * 9.0, r * 14.0, 1.7)));
    vec3 base = mix(vec3(0.24, 0.15, 0.08), vec3(0.55, 0.40, 0.22), smoothstep(0.25, 0.75, r));
    base *= 0.75 + 0.35 * streak; base *= 1.0 - 0.35 * crypt;
    base = mix(base, vec3(0.42, 0.30, 0.16), 0.5 * smoothstep(0.38, 0.42, r) * (1.0 - smoothstep(0.42, 0.48, r)));
    base *= mix(0.45, 1.0, smoothstep(0.02, 0.12, r)) * mix(1.0, 0.6, smoothstep(0.9, 1.0, r));
    diffuseColor.rgb = base; }`;
    if (fx === 'pore') col += `
  if (uMicro > 0.0) { float pn = vnoise(vPosW * 900.0); float fw = clamp(1.6 - fwidth(vPosW.x * 900.0 + vPosW.y * 900.0), 0.0, 1.0);
    diffuseColor.rgb *= 1.0 - 0.10 * fw * smoothstep(0.62, 0.9, pn); }`;
    fs = fs.replace('#include <color_fragment>', col);
    let nrm = '#include <normal_fragment_maps>';
    if (fx === 'fiber' && aux) nrm += `
  if (uFiber > 0.0 && dot(vFibW, vFibW) > 0.25) {
    vec3 fW = normalize(vFibW); vec3 nW = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
    vec3 q = cross(nW, fW); float ql = length(q);
    if (ql > 0.05) { q /= ql; vec3 ref = abs(fW.y) < .82 ? vec3(0,1,0) : vec3(1,0,0);
      vec3 tangent = normalize(cross(fW,ref));
      float u = dot(vPosW,tangent) + .58 * dot(vPosW,cross(fW,tangent)), w = dot(vPosW, fW);
      float ph1 = u * 1050.0 + 1.3 * sin(w * 90.0) + 0.7 * sin(u * 230.0);
      float ph2 = u * 2600.0 + 1.6 * sin(w * 170.0) + 0.8 * sin(u * 310.0);
      float a1 = uFiber * 0.14 * clamp(2.4 - fwidth(ph1), 0.0, 1.0);
      float a2 = uFiber * 0.08 * clamp(1.6 - fwidth(ph2), 0.0, 1.0);
      vec3 qV = normalize((viewMatrix * vec4(q, 0.0)).xyz);
      normal = normalize(normal + qV * (a1 * cos(ph1) + a2 * cos(ph2)));
      diffuseColor.rgb *= 1.0 - 0.5 * (a1 * (0.5 + 0.5 * sin(ph1)) + a2 * (0.5 + 0.5 * sin(ph2))); } }`;
    if (fx === 'pore') nrm += `
  if (uMicro > 0.0) { float e = 0.0006; float n0 = vnoise(vPosW * 900.0);
    vec3 gW = vec3(vnoise((vPosW + vec3(e,0,0)) * 900.0) - n0, vnoise((vPosW + vec3(0,e,0)) * 900.0) - n0, vnoise((vPosW + vec3(0,0,e)) * 900.0) - n0);
    float fw = clamp(1.6 - fwidth(vPosW.x * 900.0 + vPosW.y * 900.0), 0.0, 1.0);
    normal = normalize(normal - 0.35 * fw * (viewMatrix * vec4(gW, 0.0)).xyz); }`;
    fs = fs.replace('#include <normal_fragment_maps>', nrm);
    sh.vertexShader = vs; sh.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => 'tis2-' + (fx || 'none') + (aux ? '-aux' : '') + '-' + T.vf + '-' + T.va;
}

export function makeMaterial(tissue, { color, physical = true, aux = false, clippingPlanes } = {}) {
  const T = TISSUE[tissue] || TISSUE.organ;
  const P = { color: new THREE.Color(color || T.col || '#999'), roughness: T.r, metalness: 0, side: THREE.DoubleSide, clippingPlanes, clipShadows: true };
  let mat;
  if (physical) {
    mat = new THREE.MeshPhysicalMaterial({ ...P, specularIntensity: T.s ?? 0.5, clearcoat: T.cc || 0, clearcoatRoughness: T.ccr ?? 0.3, sheen: T.sh || 0, sheenColor: new THREE.Color(T.shc || '#ffffff'), sheenRoughness: T.shr ?? 0.5 });
  } else mat = new THREE.MeshStandardMaterial(P);
  mat.userData.tissue = tissue;
  patchMaterial(mat, T, aux);
  return mat;
}

// datos por vértice (atributo «fiber», vec4): eje de fibra (músculo) o coordenadas polares (iris) + oclusión de cavidades
export function computeAux(g, tissue, axis) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, n = P.length / 3;
  const A = new Float32Array(n * 4);
  if (tissue === 'muscle' && axis) for (let i = 0; i < n; i++) { A[4 * i] = axis[0]; A[4 * i + 1] = axis[1]; A[4 * i + 2] = axis[2]; }
  if (tissue === 'iris') {
    // disco fino: el eje óptico es la dirección de menor varianza; r normalizado 0 (pupila) … 1 (raíz del iris)
    let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += P[3 * i]; cy += P[3 * i + 1]; cz += P[3 * i + 2]; } cx /= n; cy /= n; cz /= n;
    const ax = minorAxis(P, cx, cy, cz); const u = Math.abs(ax[1]) < 0.9 ? cross(ax, [0, 1, 0]) : cross(ax, [1, 0, 0]); const v = cross(ax, u);
    let rmax = 1e-9; const R = new Float32Array(n), TH = new Float32Array(n);
    for (let i = 0; i < n; i++) { const dx = P[3 * i] - cx, dy = P[3 * i + 1] - cy, dz = P[3 * i + 2] - cz; const a = dx * u[0] + dy * u[1] + dz * u[2], b = dx * v[0] + dy * v[1] + dz * v[2]; R[i] = Math.hypot(a, b); TH[i] = Math.atan2(b, a); rmax = Math.max(rmax, R[i]); }
    for (let i = 0; i < n; i++) { A[4 * i] = R[i] / rmax; A[4 * i + 1] = TH[i]; }
  }
  // oclusión de cavidades: media de dot(normal, dirección a cada vecino); positiva = zona cóncava (foramen, surco, pliegue)
  const acc = new Float32Array(n), cnt = new Uint16Array(n);
  for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = I[t + k], b = I[t + (k + 1) % 3];
    const dx = P[3 * b] - P[3 * a], dy = P[3 * b + 1] - P[3 * a + 1], dz = P[3 * b + 2] - P[3 * a + 2]; const l = Math.hypot(dx, dy, dz) || 1;
    acc[a] += (N[3 * a] * dx + N[3 * a + 1] * dy + N[3 * a + 2] * dz) / l; cnt[a]++;
    acc[b] -= (N[3 * b] * dx + N[3 * b + 1] * dy + N[3 * b + 2] * dz) / l; cnt[b]++;
  }
  for (let i = 0; i < n; i++) acc[i] = cnt[i] ? acc[i] / cnt[i] : 0;
  // un paso de suavizado para quitar ruido de la triangulación
  const sm = new Float32Array(n), sc = new Uint16Array(n);
  for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k], b = I[t + (k + 1) % 3]; sm[a] += acc[b]; sc[a]++; sm[b] += acc[a]; sc[b]++; }
  for (let i = 0; i < n; i++) { const c = sc[i] ? 0.5 * acc[i] + 0.5 * sm[i] / sc[i] : acc[i]; A[4 * i + 3] = Math.max(0.6, Math.min(1, 1 - 1.8 * Math.max(0, c))); }
  g.setAttribute('fiber', new THREE.BufferAttribute(A, 4));
}
const cross = (a, b) => { const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...c) || 1; return c.map(x => x / l); };
function minorAxis(P, cx, cy, cz) {
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (let i = 0; i < P.length; i += 3) { const x = P[i] - cx, y = P[i + 1] - cy, z = P[i + 2] - cz; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  // iteración inversa aproximada: potencia sobre (traza·I − C) da el eje de menor varianza
  const tr = xx + yy + zz; let v = [0.2, 0.1, 1];
  for (let it = 0; it < 40; it++) { const w = [(tr - xx) * v[0] - xy * v[1] - xz * v[2], -xy * v[0] + (tr - yy) * v[1] - yz * v[2], -xz * v[0] - yz * v[1] + (tr - zz) * v[2]]; const l = Math.hypot(...w) || 1; v = w.map(c => c / l); }
  return v;
}
