# Pipeline reproducible de modelos

Los resultados ya están en `assets/` y `src/data/`; solo hace falta regenerarlos si cambias el procesamiento.

## 1. Descargar las fuentes (en una carpeta de trabajo propia)
| Paquete | Origen | Ruta esperada (por defecto) |
|---|---|---|
| BodyParts3D por piezas (A Bússola MED) | npm `abussola-med-models` 1.2.0 (CC BY 4.0), carpeta `detail/` | `$ATLAS_SOURCES/bussola/package/detail` |
| open-anatomy-3d 0.1.0 | npm `open-anatomy-3d` (código MIT, modelos CC BY 4.0) | `$ATLAS_SOURCES/oa3d/package/models` |
| Svitylo 3D Anatomy Data 1.2.0 (Z‑Anatomy) | npm `@authorod/svitylo-3d-anatomy-data` (ver su LICENSES.md: CC BY‑SA 4.0) | `$ATLAS_SOURCES/svitylo/package/releases/1.2.0` |

Define `ATLAS_SOURCES` (carpeta con las descargas) y `ATLAS_WORK` (carpeta de trabajo intermedia). Algunos scripts antiguos todavía tienen la ruta de la sesión original como valor por defecto: cámbiala o define las variables.

## 2. Ejecutar
```bash
node tools/detail.mjs 0.8                 # BodyParts3D → assets/detail-male.bin.gz (+ cobertura)
node tools/z-extract.mjs "$ATLAS_SOURCES/svitylo/package/releases/1.2.0" "$ATLAS_WORK/z/zdump"
python3 tools/z-align.py                  # anclas de alineación (201 huesos homólogos)
python3 tools/z-merge.py                  # alineación, deduplicación, nombres, grupos → src/data/z-names.js, bp3d-latin.js, zal.*
node tools/z-pack.mjs 1                   # simplificación, suavizado, empaquetado → assets/z-male.bin.gz, src/data/sex-xform.js
python3 tools/clean_packs.py assets/detail-male.bin.gz assets/z-male.bin.gz   # triángulos degenerados
python3 tools/audit_laterality.py         # verificación
# v5 (CORPUS 3D): recuperar resolución real de las fuentes y reempaquetar con meshoptimizer
node tools/hifi-pack.mjs 3.5              # → assets/*.mo.gz (+ *-hifi.bin.gz para auditorías); copia v4.1 en backup/packs-v4.1/
PACK_SUFFIX=-hifi node tools/audit_geometry.mjs test-results/geometry-audit-v5.json docs/AUDITORIA_GEOMETRIA_v5.md
python3 tools/audit_laterality.py         # usa *-hifi.bin.gz si existe
node tools/build.mjs                      # incrusta *.mo.gz si existe, si no *.bin.gz
```
`hifi-pack.mjs` parte de los paquetes v4.1 (`backup/packs-v4.1/`) y de las mismas fuentes; solo simplifica **menos** las piezas cuya superficie lo justifica (arista ≈ 3,5 mm, nunca más triángulos que la fuente), sin subdivisión. Comprueba la caja de cada pieza y conserva la anterior si no coincide.
Requisitos: Node 20+, Python 3.10+ con `numpy` y `scipy`.

`tools/patch_*.py` son parches aplicados durante el desarrollo; quedan como registro, no hay que volver a ejecutarlos.
