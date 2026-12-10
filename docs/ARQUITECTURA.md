# Arquitectura — Atlas Anatómico 3D (v5.1.0)

## Visión general

Aplicación web estática, sin backend, empaquetada en **un único HTML autocontenido** (≈14 MB) con el código, los estilos y los modelos 3D embebidos. Se distribuye de tres formas:

| Salida | Archivo | Uso |
|---|---|---|
| Standalone | `dist/atlas-anatomico-3d-standalone.html` | Doble clic, sin servidor, sin conexión |
| Artefacto | `dist/atlas-anatomico-3d.html` | Mismo contenido sin `<html>/<head>` (para publicar en claude.ai; si se abre suelto también funciona) |
| PWA | `dist/pwa/` (`index.html`, `sw.js`, `manifest.webmanifest`, `icon.svg`) | Alojar en cualquier hosting estático **https**; tras la primera visita se instala y se reabre sin conexión |

El HTML descargable también se puede generar **desde dentro de la app** (Acerca → Uso sin conexión): se reconstruye a partir de los estilos, modelos y código ya cargados, así que funciona igual desde la URL publicada.

## Módulos (`src/`)

| Archivo | Responsabilidad |
|---|---|
| `main.js` | Estado de la interfaz, DOM, búsqueda, fichas, enfermedades, estudio (exámenes, flashcards SM‑2, oral, progreso), catálogo por regiones, disección (multiselección, deshacer/rehacer, vistas guardadas), adaptación hombre→mujer del detalle, cuaderno y ajustes |
| `scene.js` | Motor 3D (Three.js r170): decodificación de paquetes, capas, lotes `BatchedMesh`, cortes (incl. oblicuo), explosión, etiquetas con oclusión, selección por concepto, fibras musculares, perfiles gráficos, resolución adaptativa, pérdida de contexto, miniaturas |
| `materials.js` | Materiales por tejido (CORPUS 3D): `tissueOf()` clasifica cada pieza, `TISSUE` define color/rugosidad/brillo por tejido, `makeMaterial()` crea el material y le añade el sombreado procedimental (variación de tono, estriación, porosidad, iris, oclusión de cavidades), `computeAux()` precalcula el atributo `fiber` por vértice |
| `nullviewer.js` | Visor sustituto cuando WebGL no está disponible: misma interfaz sin dibujo; el contenido académico sigue accesible |
| `ai.js` | Tutor de IA **opcional** y conmutable: desactivado / Claude (solo dentro de claude.ai) / Ollama local / servidor compatible con OpenAI |
| `notebook.js` | Cuaderno: capturas en IndexedDB, copia de seguridad (exportar / validar / importar), borrado total, exportación CSV para Anki |
| `procedural.js` | Estructuras **esquemáticas** (embarazo, lesiones de enfermedades y algunas estructuras sin modelo de referencia) |
| `games.js` | Juegos de estudio con XP y récords |
| `labs.js` | Laboratorio (fase 6): procesos fisiológicos esquemáticos sincronizados con el modelo, topografía calculada con referencias óseas, embriología por etapas |
| `data/` | Datos (ver abajo) |
| `ui.css` | Estilos; tokens de tema claro/oscuro (oscuro por defecto) |

### Datos (`src/data/`)

| Archivo | Contenido | Origen |
|---|---|---|
| `meta.js` | Sistemas y estructuras base (≈190 conceptos) | Redacción propia |
| `content1-3.js` | Fichas de las estructuras base (función, irrigación, inervación, relaciones, clínica, notas quirúrgicas) | Redacción propia con fuentes generales |
| `diseases1-3.js`, `sources.js` | Enfermedades con referencias | Redacción propia; referencias citadas por enfermedad |
| `detail-names.js` | 1652 piezas de BodyParts3D: [es, en (FMA), latín, tipo, grupo, color…] | FMA/BodyParts3D + traducción |
| `bp3d-latin.js` | 417 nombres latinos añadidos a piezas BP3D (TA vía Z‑Anatomy, emparejados por nombre y lado) | Generado por `tools/z-merge.py` |
| `z-names.js` | 1716 piezas de Z‑Anatomy + grupos virtuales | Z‑Anatomy (CC BY‑SA) + traducción latín→español |
| `detail-info.js`, `detail-info2.js` | Datos de alto rendimiento (origen, inserción, inervación, acción, irrigación; huesos) | Redacción propia con textos de referencia |
| `laterality-fixes.js` | Correcciones de lateralidad verificadas y piezas en revisión | `tools/audit_laterality.py` |
| `detail-cover.js`, `sex-xform.js` | Cobertura de grupos base y cajas hombre/mujer por grupo | Generados |

## Concepto ≠ malla

Cada **concepto** anatómico (p. ej. `heart`) existe aunque su malla base se sustituya por piezas detalladas. `Viewer.members(k)` devuelve las piezas que lo representan; la búsqueda, la selección, el foco, el resaltado y las etiquetas trabajan sobre ese conjunto («Corazón · conjunto de 28 piezas»).

## Formato de los paquetes de mallas (`assets/*.mo.gz`, v5)

`gzip( "MO1\0" | u32 longitudCabecera | cabecera JSON [{name,n,ni,mn,mx,vb,ib,lo?}] | por pieza: vértices uint16 cuantizados (xyz+relleno, 8 bytes) codificados con `encodeVertexBuffer` de meshoptimizer | índices con `encodeIndexBuffer` )`, alineado a 4 bytes. `lo` = triángulos del nivel de detalle reducido (perfil Ligero). Lo genera `tools/hifi-pack.mjs` (con `tools/meshlib.mjs`) y lo lee `decodePack()` en `scene.js`, que sigue aceptando el formato anterior:

### Formato anterior (`assets/*.bin.gz`)

`gzip( u32 longitudCabecera | cabecera JSON [{name,n,ni,big,mn,mx}] | por pieza: posiciones uint16 cuantizadas por eje en [mn,mx] con delta | índices delta uint16/uint32 )`, alineado a 4 bytes. Lo decodifican `decodePack()` (`scene.js`), `tools/clean_packs.py` y `tools/audit_laterality.py`.

## Rendimiento

- Render **bajo demanda** (solo se redibuja al cambiar algo; el pulso de selección dura ~3 s).
- `BatchedMesh` por (sistema, capa): ≈30–70 llamadas de dibujo para ≈3.400 piezas; las piezas en estado especial se dibujan sueltas.
- Con la piel totalmente opaca no se dibuja lo que queda debajo.
- Carga del detalle **por tandas** (cede el hilo cada ~12 ms) con porcentaje visible.
- Perfiles **Ligero / Equilibrado / Alto** (no hay «Ultra»: los modelos no lo justifican) y **resolución adaptativa** según el intervalo real entre fotogramas al girar.
- Recuperación ante `webglcontextlost` / `webglcontextrestored`.
- Oclusión ambiental (GTAO, solo perfil Alto) con la cámara quieta; se autodesactiva si un fotograma supera 80 ms.
- Mientras se gira o anima la cámara se dibuja a ~60 % de la resolución (`_setLowRes`) y las etiquetas reutilizan la última prueba de oclusión; al detenerse se redibuja todo nítido.
- Carga: `unpackAsync` (DecompressionStream), decodificación perezosa por pieza, lotes por tandas y `compileAsync` de sombreadores.
- Versión web (`dist/pwa/`): `index.html` sin modelos + `packs/*.bin` (gzip, formato MO1) que `GLB()` en `main.js` descarga en paralelo al abrir; `sw.js` los precachea.
- LOD: el perfil Ligero simplifica en el dispositivo las piezas de alta resolución a su nivel anterior (`MeshoptSimplifier`).
- No implementado: Web Workers y carga modular por región (todo va en un paquete; ver LIMITACIONES).

## Almacenamiento local

`localStorage` con prefijo `atlas3d.` (progreso, flashcards, notas, favoritos, listas, historial, exámenes, tiempo de estudio, vistas guardadas, ajustes) e IndexedDB `atlas3d` (capturas). Nada se envía a servidores. Copia de seguridad: JSON con `app`, `format`, `data`, `shots`, validado estrictamente al importar.

## Compilación

`node tools/build.mjs`: esbuild empaqueta `src/main.js` (IIFE, ES2020/Safari 15), incrusta CSS y paquetes en base64 y genera las tres salidas.
