# Guía para continuar el desarrollo (personas o agentes de programación)

## Reglas del proyecto
1. **No inventar contenido.** Si falta un dato anatómico o clínico, se marca «Pendiente de revisión». Toda cifra o guía clínica necesita referencia verificable.
2. **Transparencia de procedencia.** Cada geometría es de referencia (BodyParts3D, Z‑Anatomy, HRA), adaptada (modelo femenino del detalle) o esquemática (procedural). Mantén `provenance()` en `src/main.js` al día.
3. **Licencias.** Z‑Anatomy es CC BY‑SA 4.0 (CompartirIgual). No incorporar recursos sin licencia compatible verificada. Actualiza `docs/MODELOS_Y_LICENCIAS.md`.
4. **Offline primero.** Nada esencial puede depender de red, cuentas o APIs de pago. La IA es opcional (`src/ai.js`).
5. **Pruebas reales.** Cada cambio funcional debe venir con su prueba en `test/` y ejecutarse con `bash test/run-all.sh`. Indica siempre que las pruebas son en navegador emulado salvo que uses dispositivos físicos.

## Flujo de trabajo
```bash
npm install
npm run build             # dist/*.html y dist/pwa/
bash test/run-all.sh      # resultados en test-results/
python3 tools/audit_laterality.py   # auditoría de lateralidad y triángulos degenerados
```

## Dónde tocar
| Quiero… | Archivo |
|---|---|
| Añadir datos de un músculo/hueso | `src/data/detail-info2.js` (clave = nombre inglés FMA/Z en minúsculas, sin lado) |
| Corregir una lateralidad | `src/data/laterality-fixes.js` (y vuelve a ejecutar la auditoría) |
| Añadir sinónimos | `SYN_RULES` en `src/main.js` |
| Cambiar regiones del catálogo | `computeRegions()` en `src/main.js` |
| Nuevo modo de estudio | `renderStudy()` y afines en `src/main.js` |
| Motor 3D, cortes, AO, cámara, selección | `src/scene.js` (`PROFILES`, `setClip`, `_initAO`, `_animateTo`, `pickAt`, `_smartSpot`) |
| Materiales por tejido | `src/materials.js` (`TISSUE`, `tissueOf`, `patchMaterial`) |
| Resolución de las mallas | `tools/hifi-pack.mjs` + `tools/audit_geometry.mjs` (ver `docs/PIPELINE.md`) |
| Proveedor de IA | `src/ai.js` (`makeAI`) |
| Procesos fisiológicos, topografía, embriología | `src/labs.js` (`PROC`, `REG9`, `EMB`); superposiciones 3D con `viewer.setHelpers()` |
| Regenerar modelos | `docs/PIPELINE.md` |

## Ideas priorizadas (ver `docs/LIMITACIONES.md`)
1. Topografía: triángulos del cuello; dermatomas solo con datos de licencia compatible.
2. Recorridos de nervios y vasos usando la jerarquía de Z‑Anatomy (`manifest.json` → `parent`).
3. Histología y radiología con imágenes de licencia verificada, en paquetes descargables de la PWA.
4. Ejes articulares y animaciones de movimiento (requiere preparar pivotes por articulación).
5. Web Worker para decodificar paquetes y adaptar el modelo femenino.
