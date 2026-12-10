#!/usr/bin/env bash
# Ejecuta toda la batería de pruebas y guarda los resultados en test-results/.
# Requiere: npm install (playwright) y Chromium. Entorno de las pruebas: navegador emulado, no dispositivos físicos.
set -u
cd "$(dirname "$0")/.."
OUT=test-results; mkdir -p "$OUT"
run() { local name=$1; shift; echo "== $name"; local t0=$(date +%s); "$@" > "$OUT/$name.log" 2>&1; local rc=$?; echo "   código $rc · $(( $(date +%s) - t0 )) s"; tail -n 1 "$OUT/$name.log"; }
python3 tools/audit_laterality.py --json "$OUT/laterality.json" > "$OUT/laterality.log" 2>&1; echo "== lateralidad (datos)"; head -n 4 "$OUT/laterality.log"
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
