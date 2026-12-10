p = '/home/user/atlas/src/main.js'
s = open(p).read()
s = s.replace("  const organs = (d.organs || []).flatMap(o => viewer.expandKey(o));",
              "  const organs = [...new Set((d.organs || []).flatMap(o => viewer.expandKey(o, true)))];")
s = s.replace("  $$('[data-k]', body).forEach(b => b.onclick = () => { viewer.select(b.dataset.k); S.selected = b.dataset.k; viewer.focus(b.dataset.k); refreshLabels(); });",
              "  $$('[data-k]', body).forEach(b => b.onclick = () => { const ks = viewer.expandKey(b.dataset.k); viewer.focusKeys(ks.length ? ks : [b.dataset.k]); if (!viewer.S.get(b.dataset.k)?.replaced) { viewer.select(b.dataset.k); S.selected = b.dataset.k; } refreshLabels(); });")
s = s.replace("  else if (st.highlight) keys = [...st.highlight.keys];",
              "  else if (st.highlight) keys = [...st.highlight.keys].filter(k => viewer.S.get(k)?.mesh.visible).sort((a, b) => viewer.S.get(b).radius - viewer.S.get(a).radius).slice(0, 8);")
open(p, 'w').write(s)
print('ok')
