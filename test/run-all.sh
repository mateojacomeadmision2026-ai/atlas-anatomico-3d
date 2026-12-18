#!/usr/bin/env bash
# Ejecuta toda la batería de pruebas y guarda los resultados en test-results/.
# Requiere: npm install (playwright) y Chromium. Entorno de las pruebas: navegador emulado, no dispositivos físicos.
set -u
cd "$(dirname "$0")/.."
OUT=test-results; mkdir -p "$OUT"
failed=0; total=0
run() {
  local name=$1 rc t0=$SECONDS
  shift
  echo "== $name"
  "$@" > "$OUT/$name.log" 2>&1
  rc=$?
  total=$((total+1))
  if ((rc)); then failed=$((failed+1)); tail -n 10 "$OUT/$name.log"; fi
  echo "$name · código $rc · $((SECONDS-t0)) s"
}
run lateralidad python3 tools/audit_laterality.py --json "$OUT/laterality.json"
run integridad node --test test/*.test.mjs
run auditoria node test/audit.cjs "$OUT/results-audit.json"
run diseccion-escritorio node test/dissection.cjs "$OUT"
run diseccion-movil node test/dissection.cjs "$OUT" mobile
run estudio-cuaderno node test/study.cjs "$OUT"
run offline-ia node test/offline-ai.cjs "$OUT"
run regresion-escritorio node test/dbg3.cjs "$OUT"
run regresion-movil node test/dbg3.cjs "$OUT" mobile
run laboratorio-escritorio node test/labs.cjs "$OUT"
run laboratorio-movil node test/labs.cjs "$OUT" mobile
run red-sin-peticiones node test/network.cjs
run exploracion-escritorio node test/explore.cjs
run exploracion-movil node test/explore.cjs mobile
run oclusion-ambiental node test/ao.cjs
run modelo-femenino node test/female-visual.cjs
run controles-v6 node test/v6.cjs "$OUT"
echo "Resumen · $((total-failed))/$total superadas · $failed fallidas"
exit "$((failed>0))"
