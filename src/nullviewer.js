// Visor de respaldo cuando WebGL no está disponible: implementa la misma interfaz que Viewer sin dibujar nada,
// para que la búsqueda, las fichas, las enfermedades y el estudio sigan funcionando.
export class NullViewer {
  setHelpers() {}
  constructor(STRUCT, opts, reason) {
    this.isNull = true; this.reason = reason; this.opts = opts; this.sex = 'male'; this.detailLoaded = true; this.groups = new Map();
    this.state = { sysOn: {}, sysOpacity: {}, hidden: new Set(), opacity: {}, color: {}, peel: 1, isolate: null, selected: null, explode: 0, labels: false,
      clip: { axis: null, pos: 0.5, flip: false }, highlight: null, pregnancy: { on: false, week: 24 }, spot: null };
    this.S = new Map();
    for (const [k, s] of Object.entries(STRUCT)) if (!k.startsWith('preg_')) this.S.set(k, { key: k, sys: s.sys, layer: s.layer, vis: false, op: 0, replaced: false, radius: 0, detail: !!s.detail, mesh: null });
    const noop = () => this;
    for (const m of ['select', 'focus', 'applyAll', 'isolate', 'view', 'spotlight', 'setPeel', 'setClip', 'showDisease', 'setOpacity', 'setLabels', 'focusKeys', 'zoom', 'setSystem',
      'setPregnancy', 'setInsets', 'setHidden', 'setExplode', 'setColor', 'setSystemOpacity', 'setLabelKeys', 'resize', 'resetView', 'dirty', 'linkGroup', 'setClipOblique',
      'setMulti', 'setRegion', 'setDetailOnly', 'restoreState', 'setProfile'])
      this[m] = noop;
    this.renderer = { getContext: () => null, setPixelRatio() { }, domElement: document.createElement('canvas'), info: { render: {} } };
    this.scene = { environment: null, children: [] };
  }
  members(k) { return [k]; }
  expandKey(k) { return this.S.has(k) ? [k] : [...this.S.keys()].filter(x => x.startsWith(k + '_')); }
  async load() { return this; }
  loadDetail() { }
  pickAt() { return null; }
  captureState() { return {}; }
  thumbnail() { return null; }
  snapshot() { return null; }
  showNotice(host) {
    if (host.querySelector('.nogl')) return;
    const d = document.createElement('div'); d.className = 'nogl'; d.setAttribute('role', 'status');
    d.innerHTML = `<b>El modelo 3D no está disponible en este navegador</b><p>WebGL está desactivado o no es compatible (${String(this.reason).replace(/[<>&]/g, '')}). Puedes seguir usando la búsqueda, las fichas anatómicas, las enfermedades, los cuestionarios de texto, las flashcards y tu cuaderno.</p>`;
    host.appendChild(d);
  }
}
