import re, pathlib
R = pathlib.Path('/home/user/atlas/src')

def sub(s, a, b, n=1):
    assert s.count(a) >= 1, a[:80]
    return s.replace(a, b, n)

# ---- scene.js: capa de superposiciones (planos, líneas, rótulos) ----
p = R / 'scene.js'; s = p.read_text()
if 'setHelpers(' not in s:
    s = sub(s, "  dirty() { this._needs = true; }\n", """  dirty() { this._needs = true; }
  // superposiciones esquemáticas del laboratorio (planos anatómicos, líneas de regiones, rótulos)
  setHelpers(list) {
    if (!this.helperGroup) { this.helperGroup = new THREE.Group(); this.helperGroup.renderOrder = 50; this.scene.add(this.helperGroup); }
    const G = this.helperGroup;
    for (const o of [...G.children]) { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }
    G.clear();
    for (const h of list || []) {
      if (h.type === 'line') {
        const g = new THREE.BufferGeometry().setFromPoints([V(...h.a), V(...h.b)]);
        const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: h.color || '#ffd60a', depthTest: false, transparent: true, opacity: 0.95 }));
        l.renderOrder = 60; G.add(l);
      } else if (h.type === 'plane') {
        const g = new THREE.PlaneGeometry(h.w, h.h);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: h.color, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
        m.position.set(...h.point); m.lookAt(m.position.clone().add(V(...h.normal))); m.renderOrder = 55; G.add(m);
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: h.color, transparent: true, opacity: 0.8 }));
        e.position.copy(m.position); e.quaternion.copy(m.quaternion); e.renderOrder = 56; G.add(e);
      } else if (h.type === 'label') {
        const cv = document.createElement('canvas'); const fs = 44; const ctx = cv.getContext('2d'); ctx.font = `600 ${fs}px -apple-system,system-ui,sans-serif`;
        const w = Math.ceil(ctx.measureText(h.text).width) + 28; cv.width = w; cv.height = fs + 20;
        const c2 = cv.getContext('2d'); c2.fillStyle = 'rgba(0,0,0,.62)'; c2.beginPath(); c2.roundRect ? c2.roundRect(0, 0, w, fs + 20, 14) : c2.rect(0, 0, w, fs + 20); c2.fill();
        c2.font = `600 ${fs}px -apple-system,system-ui,sans-serif`; c2.fillStyle = '#fff'; c2.textBaseline = 'middle'; c2.fillText(h.text, 14, (fs + 20) / 2);
        const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true }));
        const hh = h.size || 0.022; sp.scale.set(hh * w / (fs + 20), hh, 1); sp.position.set(...h.p); sp.renderOrder = 70; G.add(sp);
      }
    }
    this.dirty();
  }
""")
    p.write_text(s)

p = R / 'nullviewer.js'; s = p.read_text()
if 'setHelpers' not in s:
    s = re.sub(r"(export class NullViewer \{[^\n]*\n)", r"\1  setHelpers() {}\n", s, count=1)
    assert 'setHelpers' in s
    p.write_text(s)

# ---- main.js: modo «Laboratorio» ----
p = R / 'main.js'; s = p.read_text()
if 'createLabs' not in s:
    s = sub(s, "import { createGames } from './games.js';", "import { createGames } from './games.js';\nimport { createLabs } from './labs.js';")
    s = sub(s, '<button data-mode="games">Juegos</button>', '<button data-mode="labs">Laboratorio</button><button data-mode="games">Juegos</button>')
    i = s.index('<button data-m="games">')
    s = s[:i] + '<button data-m="labs">${I.flask}<span>Lab</span></button>' + s[i:]
    s = sub(s, "  if (m !== 'games') games.stop();\n", "  if (m !== 'games') games.stop();\n  if (m !== 'labs') labs.stop();\n")
    s = sub(s, "  } else if (S.mode === 'games') {", """  } else if (S.mode === 'labs') {
    L.innerHTML = `${grip}<div class="dhead"><h2>Laboratorio</h2><button class="iconbtn" style="width:30px;height:30px" id="lclose" aria-label="Cerrar">${I.x}</button></div><div class="dbody" id="lbody"></div>`;
    labs.render($('#lbody'));
  } else if (S.mode === 'games') {""")
    s = sub(s, "// ---------------------------------------------------------------- arranque\n", """// ---------------------------------------------------------------- laboratorio (fase 6)
const labs = createLabs({ viewer, STRUCT, toast, store, esc, $, $$, mark,
  openPregnancy: () => { const go = () => { labs.stop(); S.mode = 'explore'; S.leftTab = 'layers'; S.leftOpen = true; if (!viewer.state.pregnancy.on) setPreg(true); renderLeft(); };
    if (S.sex !== 'female') { switchSex('female'); toast('Cargando el modelo femenino…'); const t0 = Date.now(); const iv = setInterval(() => { if (viewer.S.has('uterus') || Date.now() - t0 > 15000) { clearInterval(iv); go(); } }, 300); } else go(); } });

// ---------------------------------------------------------------- arranque
""")
    p.write_text(s)
    # icono
print('ok')
