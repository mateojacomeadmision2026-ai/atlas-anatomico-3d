// Laboratorio (fase 6): fisiología interactiva, anatomía topográfica y embriología.
// Reglas: las estructuras 3D resaltadas son las piezas reales del modelo; los diagramas 2D y las animaciones son
// ESQUEMAS EDUCATIVOS (no simulaciones cuantitativas). Los valores numéricos son valores típicos de un adulto sano en reposo
// tal como aparecen en los textos de fisiología de referencia (Guyton y Hall; Boron y Boulpaep) y se indican como tales.
const SCHEMA = '<p class="lab-badge">Esquema educativo · no es una simulación cuantitativa</p>';
const C = { open: '#30d158', closed: '#ff453a', act: '#ff9f0a', blue: '#0a84ff', red: '#ff375f', dim: '#8e8e93' };

export function createLabs(A) {
  const { viewer, STRUCT, $, $$, esc, toast, store } = A;
  let host = null, cur = null, raf = 0, playing = false, t = 0, speed = 1, last = 0, saved = null, sec = 'fisio';

  // ---------- utilidades 3D ----------
  const find = (re, o = {}) => [...viewer.S.keys()].filter(k => { const s = STRUCT[k], v = viewer.S.get(k); return s && v && !v.replaced && re.test(s.en || '') && (!o.not || !o.not.test(s.en || '')) && (!o.sys || o.sys.includes(s.sys)); });
  const coarse = ks => ks.flatMap(k => viewer.S.has(k) ? (viewer.members ? viewer.members(k) : [k]) : []);
  const pick = (re, fb, o) => { const r = find(re, o); return r.length ? r : coarse(fb || []); };
  function show(keys) { viewer.isolate(keys); viewer.focusKeys(keys); }
  function paint(map) { const st = viewer.state; for (const k of Object.keys(st.color)) if (k.startsWith('__lab') || cur?.painted?.has(k)) delete st.color[k];
    cur.painted = new Set(); for (const [k, col] of map) { st.color[k] = col; cur.painted.add(k); } viewer.applyAll(); }
  function begin() { if (!saved && !viewer.isNull) saved = viewer.captureState(); }
  function end() {
    cancelAnimationFrame(raf); playing = false;
    if (cur?.teardown) cur.teardown();
    if (cur?.painted) for (const k of cur.painted) delete viewer.state.color[k];
    viewer.setHelpers?.([]);
    if (saved) { viewer.restoreState(saved, true); saved = null; }
    cur = null;
  }

  // ---------- diagramas ----------
  const path = (f, t0, t1, X, Y, n = 160) => { let d = ''; for (let i = 0; i <= n; i++) { const tt = t0 + (t1 - t0) * i / n; d += (i ? 'L' : 'M') + X(tt).toFixed(1) + ',' + Y(f(tt)).toFixed(1); } return d; };
  const lerp = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; const u = (x - x0) / (x1 - x0 || 1); return y0 + (y1 - y0) * (0.5 - 0.5 * Math.cos(Math.PI * u)); } return pts[pts.length - 1][1]; };
  const gauss = (x, m, s, a) => a * Math.exp(-((x - m) ** 2) / (2 * s * s));

  // ciclo cardíaco (0,8 s; FC ≈ 75 lpm). Curvas de Wiggers esquemáticas con valores típicos.
  const LVP = x => lerp([[0, 8], [0.1, 12], [0.15, 80], [0.28, 120], [0.42, 100], [0.5, 8], [0.6, 5], [0.8, 8]], x);
  const AOP = x => x >= 0.15 && x <= 0.42 ? Math.max(LVP(x) - 2, 80) : x > 0.42 && x < 0.46 ? 95 + (x - 0.42) * 125 : lerp([[0, 84], [0.15, 80], [0.46, 100], [0.8, 84]], x < 0.15 ? x + 0.8 : x);
  const LAP = x => 6 + gauss(x, 0.07, 0.02, 6) + gauss(x, 0.13, 0.012, 3) + gauss(x, 0.46, 0.04, 6);
  const LVV = x => lerp([[0, 110], [0.1, 120], [0.15, 120], [0.3, 65], [0.42, 50], [0.5, 50], [0.62, 96], [0.8, 110]], x);
  const ECG = x => gauss(x, 0.05, 0.015, 0.15) - gauss(x, 0.115, 0.004, 0.12) + gauss(x, 0.125, 0.006, 1) - gauss(x, 0.138, 0.005, 0.25) + gauss(x, 0.34, 0.03, 0.3);
  function wiggers(x) {
    const W = 330, X = s => 30 + s / 0.8 * (W - 40), Yp = p => 135 - p * 0.95, Yv = v => 205 - (v - 40) * 0.55, Ye = e => 238 - e * 18;
    return `<svg viewBox="0 0 ${W} 250" class="lab-svg" role="img" aria-label="Diagrama de Wiggers esquemático">
      <text x="2" y="10" class="ax">mmHg</text>${[0, 40, 80, 120].map(p => `<line x1="28" x2="${W - 8}" y1="${Yp(p)}" y2="${Yp(p)}" class="grid"/><text x="2" y="${Yp(p) + 3}" class="ax">${p}</text>`).join('')}
      <path d="${path(AOP, 0, 0.8, X, Yp)}" stroke="${C.red}" class="ln"/><path d="${path(LVP, 0, 0.8, X, Yp)}" stroke="${C.blue}" class="ln"/><path d="${path(LAP, 0, 0.8, X, Yp)}" stroke="${C.act}" class="ln"/>
      <text x="${W - 92}" y="18" fill="${C.red}" class="lg">Aorta</text><text x="${W - 92}" y="30" fill="${C.blue}" class="lg">Ventrículo izq.</text><text x="${W - 92}" y="42" fill="${C.act}" class="lg">Aurícula izq.</text>
      <text x="2" y="155" class="ax">mL</text><path d="${path(LVV, 0, 0.8, X, Yv)}" stroke="#bf5af2" class="ln"/><text x="${W - 92}" y="160" fill="#bf5af2" class="lg">Volumen VI</text>
      <path d="${path(ECG, 0, 0.8, X, Ye)}" stroke="#64d2ff" class="ln"/><text x="2" y="240" class="ax">ECG</text>
      <line x1="${X(x)}" x2="${X(x)}" y1="4" y2="248" class="cur"/></svg>`;
  }
  function ecgConduction(x) {
    const W = 330, X = s => 20 + s / 0.8 * (W - 30), Ye = e => 205 - e * 30;
    const on = (a, b) => x >= a && x <= b;
    const node = (cx, cy, r, lbl, act) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${act ? C.act : 'none'}" stroke="${act ? C.act : C.dim}" stroke-width="2"/><text x="${cx + r + 3}" y="${cy + 3}" class="lg">${lbl}</text>`;
    return `<svg viewBox="0 0 ${W} 225" class="lab-svg" role="img" aria-label="Sistema de conducción esquemático">
      <path d="M60 30 Q40 30 40 60 L40 85 Q40 150 120 170 Q200 150 200 85 L200 60 Q200 30 180 30 Z" fill="${on(0.02, 0.1) ? 'rgba(255,159,10,.18)' : on(0.18, 0.4) ? 'rgba(255,159,10,.14)' : 'none'}" stroke="${C.dim}"/>
      <line x1="40" y1="78" x2="200" y2="78" stroke="${C.dim}" stroke-dasharray="3 3"/>
      ${node(70, 42, 6, 'Nodo sinusal', on(0, 0.05))}${node(118, 76, 5, 'Nodo AV', on(0.08, 0.17))}
      <path d="M118 82 L118 104 M118 104 L80 140 M118 104 L156 140" stroke="${on(0.16, 0.2) ? C.act : C.dim}" stroke-width="3" fill="none"/><text x="124" y="100" class="lg">Haz de His y ramas</text>
      <path d="M80 140 Q100 160 120 162 Q140 160 156 140" stroke="${on(0.18, 0.26) ? C.act : C.dim}" stroke-width="2" fill="none" stroke-dasharray="2 2"/><text x="90" y="182" class="lg">Fibras de Purkinje</text>
      <path d="${path(ECG, 0, 0.8, X, Ye)}" stroke="#64d2ff" class="ln"/><line x1="${X(x)}" x2="${X(x)}" y1="160" y2="222" class="cur"/>
      <text x="${X(0.05) - 3}" y="222" class="lg">P</text><text x="${X(0.125) - 6}" y="222" class="lg">QRS</text><text x="${X(0.34) - 3}" y="222" class="lg">T</text></svg>`;
  }
  const breathV = x => { const c = x % 4; return c < 1.6 ? 0.5 * (1 - Math.cos(Math.PI * c / 1.6)) / 1 : 0.5 * (1 + Math.cos(Math.PI * (c - 1.6) / 2.4)); }; // 0..1 (volumen corriente normalizado)
  function ventilation(x) {
    const W = 330, X = s => 30 + (s % 8) / 8 * (W - 40), Y = v => 120 - v * 70; const v = breathV(x);
    return `<svg viewBox="0 0 ${W} 200" class="lab-svg" role="img" aria-label="Volumen pulmonar esquemático">
      <text x="2" y="12" class="ax">Volumen pulmonar (esquema)</text><path d="${path(s => breathV(s), 0, 8, X, Y, 200)}" stroke="${C.blue}" class="ln"/>
      <text x="${W - 120}" y="45" class="lg">+≈500 mL (volumen corriente)</text><line x1="30" x2="${W - 8}" y1="${Y(0)}" y2="${Y(0)}" class="grid"/><text x="34" y="${Y(0) + 12}" class="lg">CRF ≈ 2,4 L</text>
      <line x1="${X(x)}" x2="${X(x)}" y1="20" y2="140" class="cur"/>
      <rect x="40" y="160" width="250" height="14" rx="7" fill="rgba(118,118,128,.2)"/><rect x="40" y="160" width="${(v * 250).toFixed(0)}" height="14" rx="7" fill="${C.blue}"/>
      <text x="40" y="192" class="lg">${x % 4 < 1.6 ? 'Inspiración: el diafragma se contrae y desciende; los intercostales externos elevan las costillas' : 'Espiración tranquila: pasiva, por retroceso elástico'}</text></svg>`;
  }
  function pathDot(d, u, col = C.act) { return `<circle r="6" fill="${col}"><animateMotion dur="0.001s" fill="freeze" keyPoints="${u.toFixed(3)};${u.toFixed(3)}" keyTimes="0;1" calcMode="linear" path="${d}"/></circle>`; }
  function circuit(u) {
    const d = 'M165 120 C 90 120 60 90 60 60 C 60 25 110 20 140 40 L 165 60 L 190 40 C 220 20 270 25 270 60 C 270 90 240 120 165 120';
    return `<svg viewBox="0 0 330 200" class="lab-svg" role="img" aria-label="Circulación pulmonar y sistémica esquemática">
      <text x="40" y="16" class="lg">Circulación pulmonar</text><text x="200" y="16" class="lg">Circulación sistémica</text>
      <path d="${d}" fill="none" stroke="${C.dim}" stroke-width="2"/><path d="M60 60 C 60 25 110 20 140 40" stroke="${C.blue}" stroke-width="4" fill="none"/><path d="M190 40 C 220 20 270 25 270 60" stroke="${C.red}" stroke-width="4" fill="none"/>
      <rect x="140" y="55" width="50" height="50" rx="10" fill="none" stroke="${C.dim}"/><text x="148" y="84" class="lg">Corazón</text><text x="40" y="150" class="lg">Pulmones (hematosis)</text><text x="220" y="150" class="lg">Tejidos</text>
      ${pathDot(d, u)}</svg>`;
  }
  function gasEx(x) { const p = (x % 6) / 6;
    return `<svg viewBox="0 0 330 200" class="lab-svg" role="img" aria-label="Intercambio gaseoso esquemático">
      <circle cx="110" cy="85" r="60" fill="rgba(100,210,255,.12)" stroke="#64d2ff"/><text x="70" y="70" class="lg">Alvéolo</text><text x="62" y="90" class="lg">PO₂ ≈ 100 mmHg</text><text x="62" y="106" class="lg">PCO₂ ≈ 40 mmHg</text>
      <rect x="185" y="20" width="40" height="140" rx="18" fill="rgba(255,55,95,.12)" stroke="${C.red}"/><text x="232" y="34" class="lg">Capilar</text><text x="232" y="50" class="lg">entra: PO₂ ≈ 40</text><text x="232" y="64" class="lg">PCO₂ ≈ 45</text><text x="232" y="150" class="lg">sale: PO₂ ≈ 100</text><text x="232" y="164" class="lg">PCO₂ ≈ 40</text>
      <circle cx="${205}" cy="${30 + p * 120}" r="7" fill="${p < 0.5 ? '#5e5ce6' : C.red}"/>
      <path d="M170 80 L188 80" stroke="${C.blue}" stroke-width="3" marker-end="url(#ar)"/><text x="150" y="74" class="lg">O₂</text><path d="M188 100 L170 100" stroke="${C.act}" stroke-width="3" marker-end="url(#ar)"/><text x="150" y="116" class="lg">CO₂</text>
      <defs><marker id="ar" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="currentColor"/></marker></defs>
      <text x="10" y="190" class="lg">Difusión pasiva a favor de gradiente (ley de Fick) a través de la barrera alveolocapilar</text></svg>`; }
  function reflex(u) { const d = 'M40 150 L40 110 C 40 80 120 80 150 60 L190 60 L190 90 L150 120 C 110 140 80 150 70 160';
    return `<svg viewBox="0 0 330 200" class="lab-svg" role="img" aria-label="Arco reflejo miotático esquemático">
      <rect x="150" y="20" width="80" height="90" rx="30" fill="none" stroke="${C.dim}"/><text x="236" y="40" class="lg">Médula espinal</text><text x="236" y="54" class="lg">(L2–L4)</text>
      <path d="${d}" fill="none" stroke="${C.dim}" stroke-width="2"/><ellipse cx="55" cy="165" rx="30" ry="12" fill="rgba(255,55,95,.2)" stroke="${C.red}"/><text x="10" y="192" class="lg">Huso muscular / cuádriceps</text>
      <text x="62" y="76" class="lg">Aferente Ia</text><text x="196" y="80" class="lg">Sinapsis</text><text x="160" y="140" class="lg">Motoneurona α</text>${pathDot(d, u)}</svg>`; }
  const APV = x => { const c = x % 5; return c < 1 ? -70 : c < 1.3 ? -70 + (c - 1) / 0.3 * 15 : c < 1.5 ? -55 + (c - 1.3) / 0.2 * 85 : c < 2.3 ? 30 - (c - 1.5) / 0.8 * 110 : c < 3.2 ? -80 + (c - 2.3) / 0.9 * 10 : -70; };
  function actionPot(x) { const W = 330, X = s => 30 + (s % 5) / 5 * (W - 40), Y = v => 110 - v * 1.1; const c = x % 5;
    const ph = c < 1 ? 'Reposo (≈ −70 mV): bomba Na⁺/K⁺ y canales de fuga de K⁺' : c < 1.3 ? 'Estímulo: despolarización hasta el umbral (≈ −55 mV)' : c < 1.5 ? 'Despolarización: se abren los canales de Na⁺ dependientes de voltaje' : c < 2.3 ? 'Repolarización: se inactivan los de Na⁺ y se abren los de K⁺' : c < 3.2 ? 'Hiperpolarización: salida de K⁺ prolongada (periodo refractario relativo)' : 'Vuelta al reposo';
    return `<svg viewBox="0 0 ${W} 200" class="lab-svg" role="img" aria-label="Potencial de acción esquemático">${[-70, -55, 0, 30].map(v => `<line x1="28" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="2" y="${Y(v) + 3}" class="ax">${v}</text>`).join('')}
      <path d="${path(APV, 0, 5, X, Y, 250)}" stroke="${C.act}" class="ln"/><line x1="${X(x)}" x2="${X(x)}" y1="10" y2="${Y(-90)}" class="cur"/><text x="4" y="190" class="lg">${ph}</text></svg>`; }
  function nephron(u) { const d = 'M50 50 L95 50 C 120 50 120 80 140 80 L140 150 C 140 175 170 175 170 150 L170 80 C 190 70 210 70 230 80 L260 80 L260 175';
    const seg = u < 0.12 ? 'Glomérulo: filtración (TFG ≈ 125 mL/min, ≈180 L/día)' : u < 0.3 ? 'Túbulo proximal: reabsorbe ≈65 % del Na⁺ y del agua, y casi toda la glucosa' : u < 0.62 ? 'Asa de Henle: contracorriente; rama descendente permeable al agua, ascendente no' : u < 0.8 ? 'Túbulo distal: ajuste de Na⁺, K⁺ y Ca²⁺ (aldosterona, PTH)' : 'Colector: reabsorción de agua regulada por ADH → orina (≈1–2 L/día)';
    return `<svg viewBox="0 0 330 200" class="lab-svg" role="img" aria-label="Nefrona esquemática"><circle cx="45" cy="50" r="16" fill="rgba(255,55,95,.15)" stroke="${C.red}"/><path d="${d}" fill="none" stroke="#ffd60a" stroke-width="5" stroke-linecap="round" opacity=".55"/>
      <text x="20" y="28" class="lg">Glomérulo</text><text x="80" y="110" class="lg">Asa de Henle</text><text x="196" y="66" class="lg">Distal</text><text x="266" y="130" class="lg">Colector</text>${pathDot(d, u)}<text x="6" y="194" class="lg">${seg}</text></svg>`; }
  function glucose(x) { const s = Math.floor((x % 8) / 4);
    return `<svg viewBox="0 0 330 200" class="lab-svg" role="img" aria-label="Regulación de la glucemia esquemática">
      <rect x="120" y="10" width="90" height="34" rx="10" fill="none" stroke="${C.dim}"/><text x="128" y="32" class="lg">Glucemia ${s ? '↓' : '↑'}</text>
      <rect x="120" y="80" width="90" height="34" rx="10" fill="none" stroke="${C.act}"/><text x="130" y="102" class="lg">Páncreas (islotes)</text>
      <rect x="10" y="150" width="140" height="34" rx="10" fill="none" stroke="${s ? C.dim : C.blue}"/><text x="16" y="172" class="lg">${s ? 'Hígado: glucogenólisis' : 'Músculo/tejido adiposo: captan'}</text>
      <rect x="180" y="150" width="140" height="34" rx="10" fill="none" stroke="${C.dim}"/><text x="186" y="172" class="lg">${s ? 'Liberación de glucosa' : 'Hígado: glucogenogénesis'}</text>
      <text x="216" y="66" class="lg" fill="${s ? C.red : C.blue}">${s ? 'Glucagón (células α)' : 'Insulina (células β)'}</text>
      <path d="M165 44 L165 78 M165 114 L80 148 M165 114 L250 148" stroke="${C.dim}" stroke-width="2" fill="none"/><text x="6" y="196" class="lg">Retroalimentación negativa: la respuesta devuelve la glucemia a su intervalo normal</text></svg>`; }
  function peristalsis(x) { const p = (x % 3) / 3; const W = 330;
    let top = '', bot = ''; for (let i = 0; i <= 60; i++) { const xx = 20 + i * 5; const k = Math.exp(-((i / 60 - p) ** 2) / 0.004); top += (i ? 'L' : 'M') + xx + ',' + (70 + k * 22); bot += (i ? 'L' : 'M') + xx + ',' + (130 - k * 22); }
    return `<svg viewBox="0 0 ${W} 200" class="lab-svg" role="img" aria-label="Peristaltismo esquemático"><path d="${top}" stroke="${C.red}" class="ln"/><path d="${bot}" stroke="${C.red}" class="ln"/>
      <circle cx="${20 + Math.min(1, p + 0.06) * 300}" cy="100" r="11" fill="#ffd60a"/><text x="20" y="160" class="lg">Contracción circular por detrás del bolo y relajación por delante</text><text x="20" y="176" class="lg">(reflejo mientérico, plexo de Auerbach) → el contenido avanza en sentido aboral</text></svg>`; }

  // ---------- procesos ----------
  const H = {
    lv: () => pick(/left ventricle/i, ['heart']), rv: () => pick(/right ventricle/i, []), la: () => pick(/left atrium/i, []), ra: () => pick(/right atrium/i, []),
    mitral: () => pick(/mitral/i, []), tric: () => pick(/tricuspid/i, []), aov: () => pick(/aortic valve/i, []), pv: () => pick(/pulmonary valve/i, []), pap: () => pick(/papillary/i, []),
    heart: () => { const h = find(/ventricle|atri|cusp|leaflet|papillary|valve|wall of ventricle/i, { sys: ['cv'], not: /vein of|artery|branch/i }); return h.length ? h : coarse(['heart']); },
  };
  const PROC = [
    { id: 'ciclo', name: 'Ciclo cardíaco', dur: 0.8, slow: 0.25, svg: wiggers,
      src: 'Diagrama de Wiggers esquemático con valores típicos en reposo (FC ≈ 75 lpm, PA ≈ 120/80 mmHg, VTD ≈ 120 mL, VTS ≈ 50 mL, VS ≈ 70 mL, FE ≈ 58 %).',
      keys: () => [...H.heart(), ...pick(/^(ascending )?aorta$|ascending aorta|pulmonary trunk/i, ['aorta'])],
      steps: [[0, 0.1, 'Sístole auricular', 'Las aurículas se contraen al final de la diástole y completan el llenado ventricular (≈20 %). Mitral y tricúspide abiertas; válvulas semilunares cerradas.', { open: ['mitral', 'tric'], closed: ['aov', 'pv'], act: ['la', 'ra'] }],
        [0.1, 0.15, 'Contracción isovolumétrica', 'Comienza la sístole ventricular: la presión del ventrículo supera la de la aurícula y cierra las válvulas AV (1.er ruido). Todas las válvulas están cerradas; el volumen no cambia.', { closed: ['mitral', 'tric', 'aov', 'pv'], act: ['lv', 'rv'] }],
        [0.15, 0.42, 'Eyección', 'Cuando la presión ventricular supera la aórtica (≈80 mmHg) se abren las semilunares y se expulsa el volumen sistólico. Pico ≈120 mmHg.', { open: ['aov', 'pv'], closed: ['mitral', 'tric'], act: ['lv', 'rv'] }],
        [0.42, 0.5, 'Relajación isovolumétrica', 'El ventrículo se relaja; al caer su presión bajo la aórtica se cierran las semilunares (2.º ruido; incisura dícrota). Todas cerradas.', { closed: ['mitral', 'tric', 'aov', 'pv'] }],
        [0.5, 0.8, 'Llenado ventricular', 'Cuando la presión ventricular cae bajo la auricular se abren mitral y tricúspide: llenado rápido y después lento (diástasis).', { open: ['mitral', 'tric'], closed: ['aov', 'pv'], act: ['la', 'ra'] }]] },
    { id: 'conduccion', name: 'Conducción eléctrica', dur: 0.8, slow: 0.2, svg: ecgConduction, src: 'El modelo 3D no incluye el tejido de conducción: se muestra en el esquema 2D y se resaltan las cavidades que se despolarizan.',
      keys: () => H.heart(),
      steps: [[0, 0.05, 'Nodo sinusal', 'El marcapasos fisiológico (aurícula derecha, cerca de la vena cava superior) genera el impulso.', { act: ['ra'] }],
        [0.05, 0.1, 'Despolarización auricular (onda P)', 'El impulso recorre ambas aurículas.', { act: ['ra', 'la'] }],
        [0.1, 0.17, 'Retraso en el nodo AV (segmento PR)', 'La conducción se enlentece en el nodo auriculoventricular y permite completar el llenado ventricular.', {}],
        [0.17, 0.27, 'His, ramas y Purkinje (QRS)', 'Conducción rápida por el haz de His, sus ramas y las fibras de Purkinje: despolarización ventricular de endocardio a epicardio.', { act: ['lv', 'rv'] }],
        [0.27, 0.8, 'Meseta y repolarización (ST y T)', 'Meseta del potencial de acción ventricular (entrada de Ca²⁺) y repolarización (onda T).', {}]] },
    { id: 'circulacion', name: 'Circulación pulmonar y sistémica', dur: 10, slow: 1, svg: x => circuit((x % 10) / 10), src: 'Recorrido esquemático de la sangre; en 3D se resaltan los vasos y cavidades reales de cada tramo.',
      keys: () => [...H.heart(), ...pick(/vena cava|pulmonary (trunk|artery|vein)|aorta|lung/i, ['heart', 'lung_l', 'lung_r', 'aorta', 'vena_cava_superior', 'vena_cava_inferior', 'pulmonary_vessels'])],
      steps: [[0, 1.2, 'Venas cavas → aurícula derecha', 'La sangre pobre en O₂ vuelve por las venas cavas superior e inferior.', { k: [/vena cava/i, /right atrium/i] }],
        [1.2, 2.4, 'Ventrículo derecho', 'Atraviesa la válvula tricúspide hacia el ventrículo derecho.', { k: [/tricuspid/i, /right ventricle/i] }],
        [2.4, 4, 'Tronco y arterias pulmonares', 'Por la válvula pulmonar sale al tronco pulmonar y a los pulmones (arterias con sangre pobre en O₂).', { k: [/pulmonary valve/i, /pulmonary (trunk|artery)/i] }],
        [4, 5, 'Pulmones: hematosis', 'Intercambio de gases en los capilares alveolares.', { k: [/lung|lobe of/i] }],
        [5, 6.2, 'Venas pulmonares → aurícula izquierda', 'La sangre oxigenada vuelve por las venas pulmonares.', { k: [/pulmonary vein/i, /left atrium/i] }],
        [6.2, 7.4, 'Ventrículo izquierdo', 'Pasa la válvula mitral hacia el ventrículo izquierdo, de pared gruesa.', { k: [/mitral/i, /left ventricle/i] }],
        [7.4, 10, 'Aorta y circulación sistémica', 'Por la válvula aórtica sale a la aorta y se distribuye a todos los tejidos.', { k: [/aortic valve/i, /aorta|aortic arch/i] }]] },
    { id: 'ventilacion', name: 'Ventilación pulmonar', dur: 8, slow: 1, svg: ventilation, src: 'Animación esquemática: los pulmones se escalan y el diafragma desciende de forma ilustrativa (≈500 mL de volumen corriente sobre una CRF ≈2,4 L, valores típicos).',
      keys: () => [...pick(/lung|lobe of (left|right) lung/i, ['lung_l', 'lung_r'], { sys: ['resp'] }), ...pick(/diaphragm/i, ['diaphragm']), ...pick(/^trachea$|bronch/i, ['trachea', 'bronchi'], { sys: ['resp'] })],
      breath: true, steps: [[0, 1.6, 'Inspiración', 'Contracción del diafragma (n. frénico, C3–C5) y de los intercostales externos: aumenta el volumen torácico, baja la presión alveolar y entra aire.', {}], [1.6, 4, 'Espiración tranquila', 'Pasiva: relajación muscular y retroceso elástico pulmonar.', {}], [4, 5.6, 'Inspiración', 'Nuevo ciclo (≈12–16 respiraciones/min en reposo).', {}], [5.6, 8, 'Espiración', 'En la espiración forzada intervienen los intercostales internos y la musculatura abdominal.', {}]] },
    { id: 'gases', name: 'Intercambio gaseoso', dur: 6, slow: 1, svg: gasEx, src: 'Presiones parciales típicas al nivel del mar (Guyton y Hall).', keys: () => pick(/lung|lobe of/i, ['lung_l', 'lung_r'], { sys: ['resp'] }),
      steps: [[0, 3, 'Captación de O₂', 'El O₂ difunde del alvéolo (PO₂ ≈ 100 mmHg) a la sangre venosa (≈ 40 mmHg) y se une a la hemoglobina.', {}], [3, 6, 'Eliminación de CO₂', 'El CO₂ difunde de la sangre (PCO₂ ≈ 45 mmHg) al alvéolo (≈ 40 mmHg); se elimina con la espiración.', {}]] },
    { id: 'reflejo', name: 'Reflejo miotático (rotuliano)', dur: 4, slow: 1, svg: x => reflex((x % 4) / 4), src: 'Esquema del arco reflejo monosináptico; en 3D se resaltan el cuádriceps, el nervio femoral y la médula reales.',
      keys: () => [...pick(/quadriceps|rectus femoris|vastus/i, ['quadriceps_l', 'quadriceps_r']), ...pick(/^femoral nerve/i, []), ...pick(/spinal cord|lumbar/i, ['spinal_cord'], { sys: ['snc'] }), ...pick(/patell/i, ['patella_l', 'patella_r'])],
      steps: [[0, 1, 'Estímulo', 'El golpe en el ligamento rotuliano estira el cuádriceps y sus husos musculares.', { k: [/patell/i, /quadriceps|vastus|rectus femoris/i] }], [1, 2, 'Vía aferente', 'Fibras Ia del nervio femoral llevan la señal a la médula (L2–L4).', { k: [/femoral nerve/i] }], [2, 2.6, 'Sinapsis', 'Sinapsis directa con la motoneurona α (monosináptico); inhibición recíproca de los isquiotibiales.', { k: [/spinal cord|lumbar/i] }], [2.6, 4, 'Respuesta', 'Contracción del cuádriceps y extensión de la rodilla.', { k: [/quadriceps|vastus|rectus femoris/i] }]] },
    { id: 'potencial', name: 'Impulso nervioso', dur: 5, slow: 1, svg: actionPot, src: 'Potencial de acción esquemático de una neurona (valores típicos).', keys: () => pick(/sciatic nerve|^median nerve/i, ['spinal_cord']), steps: [[0, 5, 'Potencial de acción', 'Sigue la curva: reposo, umbral, despolarización, repolarización e hiperpolarización. En fibras mielinizadas la conducción es saltatoria entre nodos de Ranvier.', {}]] },
    { id: 'rinon', name: 'Filtración renal y formación de orina', dur: 8, slow: 1, svg: x => nephron((x % 8) / 8), src: 'Nefrona esquemática; en 3D se resaltan los riñones, uréteres y vejiga reales.', keys: () => pick(/kidney|renal|ureter|urinary bladder/i, ['kidney_l', 'kidney_r', 'ureter_l', 'ureter_r', 'bladder'], { sys: ['uri'] }),
      steps: [[0, 8, 'Recorrido por la nefrona', 'Filtración glomerular, reabsorción y secreción tubulares, y concentración final en el túbulo colector.', {}]] },
    { id: 'glucemia', name: 'Regulación hormonal: glucemia', dur: 8, slow: 1, svg: glucose, src: 'Bucle de retroalimentación negativa esquemático; en 3D, páncreas e hígado reales.', keys: () => pick(/pancrea|liver|hepatic segment|segment .* of liver/i, ['pancreas', 'liver'], { sys: ['dig', 'endo'] }),
      steps: [[0, 4, 'Glucemia elevada', 'Tras comer, las células β secretan insulina: captación de glucosa por músculo y tejido adiposo y síntesis de glucógeno hepático.', { k: [/pancrea/i] }], [4, 8, 'Glucemia baja', 'En ayuno, las células α secretan glucagón: glucogenólisis y gluconeogénesis hepáticas.', { k: [/liver|hepatic|segment/i] }]] },
    { id: 'peristalsis', name: 'Peristaltismo', dur: 3, slow: 1, svg: peristalsis, src: 'Esquema de la onda peristáltica; en 3D, el tubo digestivo real.', keys: () => pick(/esophag|oesophag|stomach|duoden|jejun|ileum|colon/i, ['esophagus', 'stomach', 'small_intestine', 'colon'], { sys: ['dig'] }),
      steps: [[0, 3, 'Onda peristáltica', 'Contracción coordinada del músculo liso circular y longitudinal que hace avanzar el bolo.', {}]] },
  ];

  function stepAt(p, x) { const tt = x % p.dur; return p.steps.findIndex(s => tt >= s[0] && tt < s[1]); }
  let lastStep = -1;
  function applyStep(p, i) {
    if (i === lastStep) return; lastStep = i; const s = p.steps[i]; if (!s) return; const o = s[4] || {};
    const map = new Map();
    for (const kk of o.act || []) for (const k of H[kk]?.() || []) map.set(k, C.act);
    for (const kk of o.open || []) for (const k of H[kk]?.() || []) map.set(k, C.open);
    for (const kk of o.closed || []) for (const k of H[kk]?.() || []) map.set(k, C.closed);
    for (const re of o.k || []) for (const k of cur.keySet) if (re.test(STRUCT[k]?.en || '')) map.set(k, C.act);
    paint(map);
    const el = $('#labStep'); if (el) el.innerHTML = `<b>${esc(s[2])}</b><p>${esc(s[3])}</p>`;
    $$('#labSteps button').forEach((b, j) => b.setAttribute('aria-current', j === i));
  }
  function frame(now) {
    if (!cur) return; const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    if (playing) t += dt * speed * (cur.slow || 1);
    const box = $('#labSvg'); if (box) box.innerHTML = cur.svg(t % cur.dur);
    applyStep(cur, stepAt(cur, t));
    if (cur.breath) breathe(breathV(t));
    const sc = $('#labScrub'); if (sc && document.activeElement !== sc) sc.value = (t % cur.dur) / cur.dur;
    raf = requestAnimationFrame(frame);
  }
  // animación respiratoria esquemática (escala de pulmones y descenso del diafragma)
  function breathe(v) {
    if (viewer.isNull) return;
    for (const k of cur.keySet) { const s = viewer.S.get(k); const t2 = STRUCT[k]; if (!s?.mesh) continue;
      if (/diaphragm/i.test(t2.en)) s.mesh.position.set(0, -0.018 * v, 0);
      else if (/lung|lobe/i.test(t2.en)) { const c = s.center; const f = 1 + 0.05 * v; s.mesh.scale.set(f, 1 + 0.07 * v, f + 0.02 * v); s.mesh.position.set(c.x * (1 - f), c.y * (1 - (1 + 0.07 * v)) - 0.012 * v, c.z * (1 - f - 0.02 * v)); } }
    viewer.dirty();
  }
  function startProc(p) {
    end(); if (viewer.isNull) return toast('Los procesos fisiológicos necesitan el modelo 3D');
    begin(); cur = { ...p }; lastStep = -1; t = 0; playing = true; speed = 1;
    const keys = [...new Set(p.keys())]; cur.keySet = new Set(keys);
    viewer.setClip(null); viewer.setExplode(0); viewer.state.peel = 3; show(keys);
    for (const k of keys) { const s = viewer.S.get(k); if (s && p.breath) s.special = true; }
    if (p.breath) { viewer.state.highlight = { keys: new Set(keys), color: '#64d2ff' }; viewer.applyAll(); }
    cur.teardown = () => { if (p.breath) { for (const k of keys) { const s = viewer.S.get(k); if (s?.mesh) { s.mesh.scale.set(1, 1, 1); s.mesh.position.set(0, 0, 0); } } viewer.state.highlight = null; } };
    renderProc(); last = 0; raf = requestAnimationFrame(frame);
  }
  function renderProc() {
    const el = host; const p = cur;
    el.innerHTML = `<button class="btn ghost" id="labBack">← Laboratorio</button><h3 class="lab-h">${esc(p.name)}</h3>${SCHEMA}
      <div id="labSvg" class="lab-svgbox"></div>
      <div class="lab-ctrl"><button class="btn pri" id="labPlay">${playing ? 'Pausa' : 'Reproducir'}</button><button class="btn" id="labPrev" aria-label="Paso anterior">◀</button><button class="btn" id="labNext" aria-label="Paso siguiente">▶</button>
        <label>Velocidad <select id="labSpeed">${[0.25, 0.5, 1, 2].map(v => `<option value="${v}" ${v === speed ? 'selected' : ''}>${String(v).replace('.', ',')}×</option>`).join('')}</select></label></div>
      <input type="range" id="labScrub" min="0" max="1" step="0.001" value="0" aria-label="Posición en el ciclo">
      <div class="lab-steps" id="labSteps">${p.steps.map((s, i) => `<button data-i="${i}">${i + 1}. ${esc(s[2])}</button>`).join('')}</div>
      <div id="labStep" class="lab-step"></div><p class="muted lab-src">${esc(p.src)}</p>
      <p class="muted lab-src">Colores en 3D: <span style="color:${C.act}">■</span> activo · <span style="color:${C.open}">■</span> válvula abierta · <span style="color:${C.closed}">■</span> válvula cerrada.</p>`;
    $('#labBack', el).onclick = () => { end(); render(el); };
    $('#labPlay', el).onclick = e => { playing = !playing; e.target.textContent = playing ? 'Pausa' : 'Reproducir'; };
    const go = d => { const i = stepAt(p, t); const j = (i + d + p.steps.length) % p.steps.length; t = Math.floor(t / p.dur) * p.dur + p.steps[j][0] + 1e-4; playing = false; $('#labPlay', el).textContent = 'Reproducir'; };
    $('#labPrev', el).onclick = () => go(-1); $('#labNext', el).onclick = () => go(1);
    $('#labSpeed', el).onchange = e => { speed = +e.target.value; };
    $('#labScrub', el).oninput = e => { t = +e.target.value * p.dur; playing = false; $('#labPlay', el).textContent = 'Reproducir'; };
    $$('#labSteps button', el).forEach(b => b.onclick = () => { t = Math.floor(t / p.dur) * p.dur + p.steps[+b.dataset.i][0] + 1e-4; playing = false; $('#labPlay', el).textContent = 'Reproducir'; });
  }

  // ---------- topografía (calculada con referencias óseas del modelo cargado) ----------
  function landmarks() {
    const bb = k => viewer.S.get(k)?.mesh?.geometry.boundingBox;
    const sk = bb('skin'), cl = [bb('clavicle_l'), bb('clavicle_r')].filter(Boolean), rib = [bb('ribs_l'), bb('ribs_r')].filter(Boolean), pel = bb('pelvis'), lum = bb('spine_lumbar');
    if (!sk || !cl.length || !rib.length || !pel || !lum) return null;
    const mcl = cl.map(b => Math.abs((b.min.x + b.max.x) / 2)).reduce((a, c) => a + c) / cl.length; // línea medioclavicular
    const subcostal = Math.min(...rib.map(b => b.min.y)) + 0.01; // borde inferior de la parrilla costal (aprox. 10.º cartílago)
    const intertub = pel.max.y - 0.03; // aproximación al plano intertubercular
    const umb = (lum.min.y + lum.max.y) / 2 - 0.01; // plano transumbilical ≈ L3–L4
    const armX = Math.max(...rib.map(b => Math.max(Math.abs(b.min.x), Math.abs(b.max.x))));
    return { sk, mcl, armX, subcostal, intertub, umb, zFront: sk.max.z, zMid: (sk.min.z + sk.max.z) / 2, crest: pel.max.y };
  }
  const REG9 = [['Hipocondrio derecho', -1, 0], ['Epigastrio', 0, 0], ['Hipocondrio izquierdo', 1, 0], ['Flanco derecho', -1, 1], ['Región umbilical', 0, 1], ['Flanco izquierdo', 1, 1], ['Fosa ilíaca derecha', -1, 2], ['Hipogastrio', 0, 2], ['Fosa ilíaca izquierda', 1, 2]];
  // asignación por proporción de vértices: un órgano aparece en cada región que contiene al menos el 20 % de su superficie
  function regionOf(L, x, y, mode) {
    if (mode === 4) return (y >= L.umb ? 'Superior' : 'Inferior') + (x < 0 ? ' derecho' : ' izquierdo');
    const col = x < -L.mcl ? -1 : x > L.mcl ? 1 : 0; const row = y >= L.subcostal ? 0 : y >= L.intertub ? 1 : 2; return REG9.find(r => r[1] === col && r[2] === row)[0];
  }
  function organsByRegion(L, mode) {
    const out = {}; const top = L.subcostal + 0.13, bot = L.intertub - 0.13;
    for (const s of viewer.S.values()) {
      if (!s.mesh || s.replaced || !STRUCT[s.key] || s.key.startsWith('preg_') || !['dig', 'uri', 'endo', 'rep'].includes(s.sys) || s.layer < 3 || s.radius < 0.01) continue;
      const a = s.mesh.geometry.attributes.position; const step = Math.max(1, Math.floor(a.count / 400)); const cnt = {}; let n = 0;
      for (let i = 0; i < a.count; i += step) { const y = a.getY(i); n++; if (y > top || y < bot || Math.abs(a.getX(i)) > L.armX) continue; const r = regionOf(L, a.getX(i), y, mode); cnt[r] = (cnt[r] || 0) + 1; }
      const nm = STRUCT[s.key].es.replace(/ (derech|izquierd)\w*$/, '');
      for (const [r, c] of Object.entries(cnt)) if (c / n >= 0.2) (out[r] ||= new Set()).add(nm);
    }
    return out;
  }
  function overlay(kind) {
    const L = landmarks(); if (!L) return toast('Espera a que termine de cargar el modelo');
    begin(); const z = L.zFront + 0.01, w = 0.3, list = [];
    if (kind === 'planos') {
      const c = L.sk.getCenter ? L.sk.getCenter(new (L.sk.min.constructor)()) : null; const cy = (L.sk.min.y + L.sk.max.y) / 2, h = L.sk.max.y - L.sk.min.y;
      list.push({ type: 'plane', normal: [1, 0, 0], point: [0, cy, L.zMid], w: 0.5, h: h * 1.05, color: '#ff375f', label: 'Plano sagital (medio)' });
      list.push({ type: 'plane', normal: [0, 0, 1], point: [0, cy, L.zMid], w: 0.8, h: h * 1.05, color: '#0a84ff', label: 'Plano coronal (frontal)' });
      list.push({ type: 'plane', normal: [0, 1, 0], point: [0, L.umb, L.zMid], w: 0.8, h: 0.5, color: '#30d158', label: 'Plano transversal (axial)' });
    } else {
      const y0 = L.subcostal + 0.13, y3 = L.intertub - 0.13;
      if (kind === 'cuadrantes') { list.push({ type: 'line', a: [0, y0, z], b: [0, y3, z], color: '#ffd60a' }, { type: 'line', a: [-w / 1.6, L.umb, z], b: [w / 1.6, L.umb, z], color: '#ffd60a' });
        [['Superior derecho', -1, 1], ['Superior izquierdo', 1, 1], ['Inferior derecho', -1, -1], ['Inferior izquierdo', 1, -1]].forEach(([n, sx, sy]) => list.push({ type: 'label', p: [sx * 0.07, L.umb + sy * 0.07, z + 0.01], text: n })); }
      else { for (const x of [-L.mcl, L.mcl]) list.push({ type: 'line', a: [x, y0, z], b: [x, y3, z], color: '#ffd60a' });
        for (const y of [L.subcostal, L.intertub]) list.push({ type: 'line', a: [-w / 1.6, y, z], b: [w / 1.6, y, z], color: '#ffd60a' });
        const ys = [(y0 + L.subcostal) / 2, (L.subcostal + L.intertub) / 2, (L.intertub + y3) / 2], xs = [-(L.mcl + 0.06), 0, L.mcl + 0.06];
        for (const [n, c, r] of REG9) list.push({ type: 'label', p: [xs[c + 1], ys[r], z + 0.01], text: n.replace('Región ', '').replace('Hipocondrio', 'Hipocondrio').split(' ').slice(0, 2).join(' ') }); }
    }
    viewer.state.peel = kind === 'planos' ? 1 : 2.85; viewer.applyAll(); viewer.setHelpers?.(list); viewer.view('anterior');
    return L;
  }
  // preguntas de relaciones espaciales generadas con la geometría del modelo (solo diferencias claras ≥ 4 cm)
  function relationQuestion() {
    const pool = [...viewer.S.values()].filter(s => s.mesh && !s.replaced && STRUCT[s.key] && !STRUCT[s.key].review && s.radius > 0.015 && ['mus', 'esq', 'dig', 'cv', 'resp', 'uri', 'snp'].includes(s.sys));
    for (let tries = 0; tries < 2000; tries++) {
      const a = pool[Math.floor(Math.random() * pool.length)], b = pool[Math.floor(Math.random() * pool.length)]; if (!a || !b || a === b) continue;
      const ca = a.mesh.geometry.boundingBox, cb = b.mesh.geometry.boundingBox; const A3 = [(ca.min.x + ca.max.x) / 2, (ca.min.y + ca.max.y) / 2, (ca.min.z + ca.max.z) / 2], B3 = [(cb.min.x + cb.max.x) / 2, (cb.min.y + cb.max.y) / 2, (cb.min.z + cb.max.z) / 2];
      if (Math.hypot(A3[0] - B3[0], A3[1] - B3[1], A3[2] - B3[2]) > 0.16 || a.sys !== b.sys || STRUCT[a.key].base === STRUCT[b.key].base) continue; // pares cercanos: preguntas con sentido anatómico
      const axis = ['y', 'z', 'x'][Math.floor(Math.random() * 3)];
      if (axis === 'y' && Math.abs(A3[1] - B3[1]) > 0.06 && Math.max(ca.min.y, cb.min.y) > Math.min(ca.max.y, cb.max.y)) return { a: a.key, b: b.key, q: 'superior o inferior', ans: A3[1] > B3[1] ? 'superior' : 'inferior', opts: ['superior', 'inferior'] };
      if (axis === 'z' && Math.abs(A3[2] - B3[2]) > 0.04 && Math.abs(A3[1] - B3[1]) < 0.12 && Math.max(ca.min.z, cb.min.z) > Math.min(ca.max.z, cb.max.z)) return { a: a.key, b: b.key, q: 'anterior o posterior', ans: A3[2] > B3[2] ? 'anterior' : 'posterior', opts: ['anterior', 'posterior'] };
      if (axis === 'x' && Math.sign(A3[0]) === Math.sign(B3[0]) && Math.abs(A3[0]) > 0.01 && Math.abs(Math.abs(A3[0]) - Math.abs(B3[0])) > 0.04 && Math.abs(A3[1] - B3[1]) < 0.15) return { a: a.key, b: b.key, q: 'medial o lateral', ans: Math.abs(A3[0]) < Math.abs(B3[0]) ? 'medial' : 'lateral', opts: ['medial', 'lateral'] };
    }
    return null;
  }

  // ---------- embriología (esquemas por semana) ----------
  const EMB = [
    ['Fecundación', 'Día 0', 'Unión del espermatozoide y el ovocito secundario en la ampolla de la trompa uterina: se completa la meiosis II y se forma el cigoto (46 cromosomas).', '<circle cx="90" cy="70" r="42" fill="rgba(255,214,10,.15)" stroke="#ffd60a"/><circle cx="90" cy="70" r="10" fill="#ff9f0a"/><path d="M175 60 q -30 10 -45 10" stroke="#64d2ff" stroke-width="3" fill="none"/><circle cx="178" cy="60" r="5" fill="#64d2ff"/>'],
    ['Segmentación', 'Días 1–3', 'Divisiones mitóticas sin crecimiento (blastómeros) mientras el embrión avanza por la trompa; mórula de 12–16 células hacia el día 3.', [0, 1, 2, 3].map(i => `<circle cx="${70 + (i % 2) * 34}" cy="${52 + Math.floor(i / 2) * 34}" r="17" fill="rgba(255,159,10,.25)" stroke="#ff9f0a"/>`).join('')],
    ['Blastocisto', 'Días 4–6', 'Aparece la cavidad (blastocele): trofoblasto periférico (futura placenta) y masa celular interna o embrioblasto (futuro embrión).', '<circle cx="90" cy="70" r="48" fill="none" stroke="#ff9f0a" stroke-width="6"/><path d="M58 40 q 32 -16 64 0 q -10 22 -32 22 q -22 0 -32 -22" fill="#bf5af2"/><text x="150" y="50" class="lg">Masa celular interna</text><text x="150" y="110" class="lg">Trofoblasto</text>'],
    ['Implantación y disco bilaminar', 'Semanas 1–2', 'El blastocisto se implanta en el endometrio (≈ día 6–7). El embrioblasto forma el disco bilaminar: epiblasto e hipoblasto; aparecen la cavidad amniótica y el saco vitelino.', '<rect x="40" y="62" width="110" height="8" fill="#64d2ff"/><rect x="40" y="70" width="110" height="8" fill="#ffd60a"/><path d="M40 62 q 55 -50 110 0" fill="none" stroke="#64d2ff"/><path d="M40 78 q 55 50 110 0" fill="none" stroke="#ffd60a"/><text x="158" y="40" class="lg">Amnios / epiblasto</text><text x="158" y="110" class="lg">Hipoblasto / saco vitelino</text>'],
    ['Gastrulación: tres capas germinales', 'Semana 3', 'Se forma la línea primitiva; células del epiblasto migran y originan endodermo, mesodermo y ectodermo (disco trilaminar). Aparece la notocorda.', '<rect x="40" y="50" width="120" height="10" fill="#0a84ff"/><rect x="40" y="62" width="120" height="10" fill="#ff375f"/><rect x="40" y="74" width="120" height="10" fill="#ffd60a"/><text x="168" y="58" class="lg">Ectodermo: piel, sistema nervioso</text><text x="168" y="70" class="lg">Mesodermo: músculo, hueso, corazón, riñón</text><text x="168" y="82" class="lg">Endodermo: epitelios digestivo y respiratorio</text>'],
    ['Neurulación', 'Semanas 3–4', 'La notocorda induce la placa neural, que se pliega (surco y pliegues neurales) y se cierra en tubo neural (neuroporo craneal ≈ día 25, caudal ≈ día 27). Las células de la cresta neural migran. Un cierre defectuoso causa espina bífida o anencefalia.', '<path d="M40 90 q 50 -60 100 0" fill="none" stroke="#0a84ff" stroke-width="6"/><circle cx="90" cy="62" r="12" fill="none" stroke="#0a84ff" stroke-width="4"/><circle cx="90" cy="100" r="5" fill="#ff375f"/><text x="150" y="60" class="lg">Tubo neural</text><text x="150" y="104" class="lg">Notocorda</text>'],
    ['Desarrollo cardiovascular', 'Semanas 3–8', 'El tubo cardíaco late hacia el día 22; se pliega (asa cardíaca) y se tabica en cuatro cavidades entre las semanas 4 y 7. La circulación fetal usa el foramen oval y el conducto arterioso.', '<path d="M90 30 q 40 20 0 40 q -40 20 0 40" fill="none" stroke="#ff375f" stroke-width="8" stroke-linecap="round"/><text x="140" y="70" class="lg">Asa cardíaca</text>'],
    ['Extremidades', 'Semanas 4–8', 'Esbozos de los miembros superiores (≈ día 26) y luego inferiores; la cresta ectodérmica apical guía el crecimiento proximodistal. Los dedos se individualizan por apoptosis (semanas 6–8).', '<ellipse cx="90" cy="70" rx="30" ry="45" fill="none" stroke="#ff9f0a"/><path d="M118 55 q 25 -5 35 5" stroke="#ff9f0a" stroke-width="6" fill="none"/><path d="M118 95 q 25 5 35 15" stroke="#ff9f0a" stroke-width="6" fill="none"/>'],
    ['Periodo fetal', 'Semanas 9–38', 'Crecimiento y maduración de órganos ya formados. En el modelo femenino, el módulo de embarazo muestra el útero y el feto (esquemáticos) por semana.', '<circle cx="90" cy="70" r="50" fill="rgba(231,183,200,.2)" stroke="#e7b7c8"/><circle cx="80" cy="55" r="14" fill="#e7b7c8"/><ellipse cx="95" cy="82" rx="22" ry="16" fill="#e7b7c8"/>'],
  ];

  // ---------- render del panel ----------
  function render(el) {
    end(); host = el;
    const tab = (id, n) => `<button data-sec="${id}" aria-current="${sec === id ? 'page' : 'false'}">${n}</button>`;
    el.innerHTML = `<div class="studynav lab-nav">${tab('fisio', 'Fisiología')}${tab('topo', 'Topografía')}${tab('embrio', 'Embriología')}</div><div id="labBody"></div>`;
    $$('[data-sec]', el).forEach(b => b.onclick = () => { sec = b.dataset.sec; render(el); });
    const B = $('#labBody', el);
    if (sec === 'fisio') {
      B.innerHTML = `${SCHEMA}<p class="muted" style="font-size:12.5px">Cada proceso resalta en el modelo 3D las estructuras reales que participan y sincroniza un esquema 2D con el texto. Controla la reproducción, la velocidad y los pasos.</p>
        <div class="lab-grid">${PROC.map(p => `<button class="gcard" data-p="${p.id}"><b>${esc(p.name)}</b><small>${esc(p.steps.length)} paso${p.steps.length > 1 ? 's' : ''}</small></button>`).join('')}</div>
        <p class="muted lab-src">Pendiente: contracción muscular (sarcómero), sinapsis química detallada, homeostasis térmica y del agua.</p>`;
      $$('[data-p]', B).forEach(b => b.onclick = () => startProc(PROC.find(p => p.id === b.dataset.p)));
    } else if (sec === 'topo') {
      B.innerHTML = `<p class="muted" style="font-size:12.5px">Superposiciones calculadas con referencias óseas del modelo cargado (clavículas, parrilla costal, pelvis y columna lumbar). Son <b>aproximaciones esquemáticas</b> de las líneas y planos clínicos.</p>
        <div class="lab-grid"><button class="gcard" data-o="planos"><b>Planos y ejes</b><small>Sagital, coronal y transversal</small></button><button class="gcard" data-o="regiones"><b>9 regiones abdominales</b><small>Líneas medioclaviculares, planos subcostal e intertubercular</small></button><button class="gcard" data-o="cuadrantes"><b>4 cuadrantes</b><small>Línea media y plano transumbilical</small></button><button class="gcard" data-o="rel"><b>Relaciones espaciales</b><small>Preguntas generadas con la geometría real</small></button></div>
        <div id="topoOut"></div>
        <div class="sec"><h4>Términos de orientación</h4><div class="hy">${[['Posición anatómica', 'De pie, mirada al frente, brazos a los lados con las palmas hacia delante y pies juntos.'], ['Superior / inferior', 'Más cerca de la cabeza / de los pies.'], ['Anterior (ventral) / posterior (dorsal)', 'Hacia la cara anterior / hacia la espalda.'], ['Medial / lateral', 'Más cerca / más lejos del plano medio.'], ['Proximal / distal', 'En los miembros: más cerca / más lejos de la raíz del miembro.'], ['Superficial / profundo', 'Más cerca / más lejos de la superficie corporal.'], ['Homolateral / contralateral', 'Del mismo lado / del lado opuesto.']].map(([h, x]) => `<div class="hyr"><span>${h}</span><p>${x}</p></div>`).join('')}</div></div>`;
      $$('[data-o]', B).forEach(b => b.onclick = () => {
        const o = b.dataset.o; const out = $('#topoOut', B);
        if (o === 'rel') return relQuiz(out);
        end(); const L = overlay(o); if (!L) return;
        if (o === 'planos') { out.innerHTML = `<div class="sec"><p>Plano <b>sagital</b> (rojo): divide en derecha e izquierda. <b>Coronal</b> (azul): anterior y posterior. <b>Transversal</b> (verde, aquí a la altura transumbilical): superior e inferior. Ejes: longitudinal (craneocaudal), transversal (laterolateral) y sagital (anteroposterior).</p><button class="btn" id="topoX">Quitar superposición</button></div>`; }
        else { const R = organsByRegion(L, o === 'cuadrantes' ? 4 : 9);
          out.innerHTML = `<div class="sec"><h4>Órganos por ${o === 'cuadrantes' ? 'cuadrante' : 'región'} en este modelo</h4><div class="hy">${Object.entries(R).map(([n, s]) => `<div class="hyr"><span>${esc(n)}</span><p>${esc([...s].slice(0, 14).join(', '))}${s.size > 14 ? '…' : ''}</p></div>`).join('') || '<p class="muted">Carga el detalle completo para ver los órganos.</p>'}</div>
            <p class="muted lab-src">Cada órgano aparece en las regiones que contienen al menos el 20 % de su superficie en este modelo. Derecha e izquierda son las del paciente.</p><button class="btn" id="topoX">Quitar superposición</button></div>`; }
        $('#topoX', out).onclick = () => { end(); out.innerHTML = ''; };
      });
    } else {
      B.innerHTML = `<p class="lab-badge">Esquemas educativos de referencia · no son modelos embriológicos tridimensionales</p>
        <div class="emb">${EMB.map(([n, w, txt, svg], i) => `<details ${i === 0 ? 'open' : ''}><summary><b>${esc(n)}</b><span>${esc(w)}</span></summary><svg viewBox="0 0 360 140" class="lab-svg" role="img" aria-label="${esc(n)} (esquema)">${svg}</svg><p>${esc(txt)}</p></details>`).join('')}</div>
        <div class="actions"><button class="btn pri" id="embPreg">Ver el periodo fetal en 3D (modelo femenino)</button></div>
        <p class="muted lab-src">Fuentes generales: Moore, Persaud y Torchia, <i>Embriología clínica</i>; Sadler, <i>Langman. Embriología médica</i>. Las semanas son aproximadas (edad del desarrollo desde la fecundación).</p>`;
      $('#embPreg', B).onclick = () => A.openPregnancy();
    }
  }
  function relQuiz(out) {
    end(); const q = relationQuestion(); if (!q) { out.innerHTML = '<p class="muted">Carga el detalle completo para generar preguntas.</p>'; return; }
    begin(); viewer.isolate([q.a, q.b]); viewer.focusKeys([q.a, q.b]);
    out.innerHTML = `<div class="sec"><p class="q">¿«${esc(STRUCT[q.a].es)}» es ${q.q} respecto a «${esc(STRUCT[q.b].es)}»?</p><div class="opts">${q.opts.map(o => `<button class="opt" data-a="${o}">${o[0].toUpperCase() + o.slice(1)}</button>`).join('')}</div><div id="relFb"></div></div>`;
    $$('[data-a]', out).forEach(b => b.onclick = () => {
      const ok = b.dataset.a === q.ans; b.classList.add(ok ? 'ok' : 'bad'); if (!ok) $(`[data-a="${q.ans}"]`, out).classList.add('ok');
      A.mark(STRUCT[q.a].base, ok); viewer.state.color[q.a] = '#ff9f0a'; viewer.state.color[q.b] = '#0a84ff'; cur = { painted: new Set([q.a, q.b]) }; viewer.applyAll();
      $('#relFb', out).innerHTML = `<div class="feedback"><b style="color:${ok ? 'var(--ok)' : 'var(--bad)'}">${ok ? 'Correcto' : 'Incorrecto'}</b>: es <b>${q.ans}</b>. En 3D: <span style="color:#ff9f0a">■</span> ${esc(STRUCT[q.a].es)} · <span style="color:#0a84ff">■</span> ${esc(STRUCT[q.b].es)}. Calculado con la posición real de ambas piezas en el modelo.</div><button class="btn pri" id="relNext" style="margin-top:8px">Otra pregunta</button>`;
      $('#relNext', out).onclick = () => relQuiz(out);
    });
  }
  return { render, stop: end, active: () => !!cur, PROC, relationQuestion, landmarks };
}
