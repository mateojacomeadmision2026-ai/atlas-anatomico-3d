# Informe de cambios — v5.1.0

## v5.1.0 · Fluidez y publicación web
Motivo: en móviles y tabletas el atlas se trababa. Causas encontradas al medir (`test/perf.cjs`):
| Causa | Antes | Ahora |
|---|---|---|
| Perfil automático demasiado alto | móvil → Equilibrado (materiales físicos, 1,5×, oclusión ambiental); iPad (pantalla > 980 px) → **Alto** (2×) | táctil, poca memoria o ≤ 4 núcleos → **Ligero**; ordenadores → Equilibrado; **Alto solo si se elige** |
| Coste por píxel al girar | resolución completa en cada fotograma | ~60 % de la resolución mientras se gira o anima la cámara; al soltar se redibuja nítido |
| Etiquetas al girar | prueba de oclusión con rayos contra todas las mallas cada 4 fotogramas (≈20 ms) | se reutiliza el último resultado; se recalcula al detener la cámara (≈4 ms de JS por fotograma al girar) |
| Oclusión ambiental | Equilibrado y Alto; se aceptaban tirones de hasta 350 ms al soltar | solo Alto; se apaga sola si un fotograma supera 80 ms |
| Carga del detalle | descompresión y decodificación de todo el paquete de golpe (≈750 ms bloqueado) y construcción de lotes en un bloque | descompresión con `DecompressionStream` (fuera del hilo principal), decodificación pieza a pieza y lotes por tandas de 12 ms; sombreadores precompilados con `compileAsync` |
| Resolución adaptativa | podía restablecer la resolución completa en mitad de un giro | respeta el modo de giro |
| Versión web | HTML de 14 MB con los modelos en base64 | `index.html` de 2,1 MB + 6 modelos binarios (8,4 MB) descargados en paralelo y precacheados por el service worker; incluye el HTML de un solo archivo para «Descargar el atlas completo» |

Publicación: repositorio `mateojacomeadmision2026-ai/atlas-anatomico-3d` (código en `main`, sitio compilado en `gh-pages`).

# Informe de cambios — v5.0.0

## CORPUS 3D · Reconstrucción visual de alta fidelidad (v5.0.0)
Se trabajó **sobre el artefacto existente** (copia de seguridad completa de v4.1 en `backup/`: HTML del artefacto, HTML independiente, código fuente y paquetes de mallas originales en `backup/packs-v4.1/`). No se eliminó ninguna función, sistema, ficha, juego, simulación ni dato de progreso.

### 1. Auditoría (reproducible)
- `tools/audit_geometry.mjs` compara **cada una de las 3.368 piezas** del modelo detallado con su malla de origen (BodyParts3D vía A Bússola MED; Z‑Anatomy) y mide topología (bordes abiertos, aristas no‑manifold, orientación incoherente). Informes: `docs/AUDITORIA_GEOMETRIA.md` (v4.1) y `docs/AUDITORIA_GEOMETRIA_v5.md` (v5).
- Hallazgo principal: el empaquetado anterior había **simplificado en exceso** músculos y órganos de tórax (mediana 47 % de los triángulos originales), abdomen (53 %) y cuello (54 %). Cabeza, manos y pies ya estaban prácticamente a la resolución de la fuente.
- Defectos de **geometría** (no de render) encontrados y corregidos: fragmento suelto de 6 triángulos del esternocleidomastoideo derecho situado en el lado izquierdo; fragmentos sueltos en 9 piezas más (186 triángulos en total); triángulos degenerados tras la cuantización. Defectos que **se mantienen** por ser propios de las fuentes: bordes abiertos en vasos, nervios, ligamentos y fascias (son láminas o tubos abiertos), orientación incoherente en pocas piezas (se dibujan a doble cara).

### 2. Geometría de mayor fidelidad (solo datos reales)
- `tools/hifi-pack.mjs` recupera resolución **de las mismas mallas de origen** (mismas claves, mismos nombres, misma procedencia y licencia): objetivo por superficie de arista ≈ 3,5 mm en músculos, fascias, huesos y órganos, **nunca más triángulos que la fuente y sin subdivisión ni detalle inventado**. Verificación automática de la caja de cada pieza contra la fuente y contra la versión anterior (0 rechazadas).
- Resultado: **252 piezas mejoradas**, 3.116 sin cambios; 1.101.959 → **1.630.712 triángulos**. Mediana de músculos conservados: tórax 47 → 99 %, abdomen y pelvis 53 → 100 %, cuello 54 → 62 %, extremidades 93 → 100 %; huesos de tórax 70 → 100 %, de abdomen 62 → 100 %.
- Nuevo formato de paquete `MO1` con el códec de **meshoptimizer** (MIT): el HTML **baja** de 14,7 a 13,9 MB pese a tener un 48 % más de triángulos. Decodificador WebAssembly con alternativa en JavaScript puro si el visor bloquea WebAssembly.
- **Niveles de detalle reales**: cada pieza mejorada guarda el número de triángulos anterior; el perfil **Ligero** la simplifica en el dispositivo a ese nivel (mismo resultado visual que v4.1, para equipos modestos).
- Lateralidad re‑auditada sobre los paquetes nuevos: 2.700 piezas, 0 invertidas, 0 triángulos degenerados.

### 3. Materiales por tejido (`src/materials.js`)
- Clasificación de cada pieza en tejido (músculo, tendón/fascia, ligamento, hueso, cartílago, diente, arteria, vena, nervio, encéfalo, pulmón, hígado, intestino, riñón, bazo, glándula, válvula, linfático, bolsa sinovial y 8 partes del ojo) a partir de su sistema, tipo y nombre.
- Materiales físicos (`MeshPhysicalMaterial`: brillo húmedo con *clearcoat*, *sheen* en músculo, especular por tejido) en los perfiles Equilibrado y Alto; estándar en Ligero.
- Variación de tono procedimental (ruido 3D), **estriación** del músculo según su eje principal (se indica que la dirección real varía), **porosidad** del hueso que se desvanece a distancia, oclusión de cavidades precalculada por vértice (pliegues y surcos más oscuros sin coste por fotograma).
- **Ojo**: córnea transparente con reflejo, humor acuoso y vítreo casi invisibles, cristalino ámbar translúcido, iris con estrías radiales, criptas y collarete procedimentales y pupila oscura, esclerótica marfil, coroides y retina diferenciadas.
- Se conservan los **colores educativos** (arterias rojas, venas azules, nervios amarillos, hueso marfil).

### 4. Motor de render
- **Oclusión ambiental (GTAO)** en el perfil Alto, calculada en un único fotograma cuando la cámara se detiene (sin coste al girar). Coste medido: si un fotograma con AO tarda > 350 ms (medido con espera a la GPU), se desactiva sola y queda registrado (`viewer.aoAutoOff`). En el entorno de pruebas sin GPU tarda ≈ 1 s y se desactiva automáticamente, como estaba previsto.
- Antialiasing del navegador en el render normal y MSAA ×4 en el búfer de composición con AO, mapeo tonal neutro, entorno de estudio (PMREM), luz que acompaña a la cámara. No se añadieron sombras proyectadas: su coste con 1,6 M triángulos no se justifica (ver LIMITACIONES).

### 5. Exploración
- **Selección táctil** con tolerancia: si el dedo no cae exactamente sobre una estructura, se busca en anillos de 8 y 16 px (vasos y nervios finos); margen de movimiento mayor para toques.
- **Centrado suave**: la cámara orbita alrededor del objetivo (en vez de cruzar el modelo en línea recta), con duración según el recorrido (450–900 ms) y curva de aceleración/frenado; tocar el modelo interrumpe la animación.
- **Transparencia inteligente**: con una estructura resaltada, solo se atenúan casi del todo (7 %) las piezas que la tapan desde la vista actual; el resto queda al 30 % como contexto. Se recalcula al detener la cámara.
- **Transiciones entre sistemas**: fundido de ~280 ms al mostrar u ocultar un sistema (cambio inmediato si el equipo es lento); respeta la opacidad elegida por el usuario.
- **Etiquetas sin solapes**: si no caben, se conservan la seleccionada y las más centrales.

### 6. Corrección encontrada durante las pruebas
- **Importar una copia de seguridad podía perder los datos** al recargar la página justo después (Chromium no siempre había escrito localStorage; reproducido también en v4.1, 1 de cada 3 intentos). Ahora la copia restaurada se guarda además en IndexedDB y se reaplica al arrancar si falta (máximo 2 reintentos).

### 7. Pruebas nuevas
`test/explore.cjs` (escritorio y móvil emulado), `test/ao.cjs`, `test/compare-visual.cjs` (capturas antes/después de 8 vistas en `test-results/visual/`), `tools/audit_geometry.mjs`.


## Fase 6 · Laboratorio: fisiología, topografía y embriología (v4.1.0)
Nuevo modo **Laboratorio** (barra superior y pestaña «Lab» en móvil), módulo `src/labs.js`.
- **Fisiología interactiva (10 procesos):** ciclo cardíaco (diagrama de Wiggers + válvulas abiertas/cerradas coloreadas en las piezas reales del corazón), conducción eléctrica con ECG, circulación pulmonar y sistémica (recorrido por los vasos y cavidades reales), ventilación (pulmones y diafragma reales animados de forma ilustrativa), intercambio gaseoso, reflejo rotuliano, potencial de acción, nefrona, regulación de la glucemia y peristaltismo. Controles: reproducir/pausa, paso anterior/siguiente, velocidad 0,25–2×, barra de posición y pasos con texto sincronizado. Todos llevan el aviso «Esquema educativo · no es una simulación cuantitativa»; las cifras son valores típicos de adulto en reposo de los textos de referencia (Guyton y Hall; Boron y Boulpaep) y se presentan como tales.
- **Topografía:** planos sagital, coronal y transversal superpuestos; 9 regiones abdominales y 4 cuadrantes trazados a partir de referencias óseas del modelo cargado (clavículas, parrilla costal, pelvis, columna lumbar), con la lista de órganos de cada región calculada por proporción de superficie (≥ 20 %); términos de orientación; preguntas de relaciones espaciales (superior/inferior, anterior/posterior, medial/lateral) generadas con la posición real de pares de piezas cercanas del mismo sistema.
- **Embriología:** cronología de 9 etapas (fecundación → periodo fetal) con esquemas 2D etiquetados como tales y enlace al modelo de embarazo del modelo femenino.
- Al salir de un proceso se restaura la escena y la cámara anteriores.
- **Histología y radiología: no incluidas** (ver LIMITACIONES).


## Fase 1 · Auditoría y errores críticos (verificados con pruebas)
| Problema de la auditoría | Estado real encontrado | Corrección |
|---|---|---|
| Lateralidad del flexor corto del pulgar | **Confirmado**: 100 % de la malla en el lado opuesto | Intercambiado (`laterality-fixes.js`) |
| Lateralidad del ligamento temporomandibular lateral | **Confirmado** | Intercambiado |
| Otras inversiones bilaterales | Auditoría de 2.700 piezas: 3 pares más confirmados (brazo del colículo superior, constrictor medio de la faringe, vena lumbar ascendente); 1 dudoso (nervio vago derecho) | 5 pares corregidos; vago marcado «en revisión» y excluido de exámenes. Falsos positivos («ventrículo derecho», «arteria coronaria derecha»…) documentados |
| Concepto «corazón» desaparece del buscador en modo detallado | **Confirmado**: el buscador descartaba conceptos sustituidos por piezas | Concepto ≠ malla: se busca, selecciona, resalta y encuadra como conjunto («28 piezas») |
| Denominadores de progreso incorrectos | **Confirmado**: dependían de qué mallas estaban cargadas | Universo estable de conceptos (3.499 en hombre, igual antes y después del detalle) |
| Etiquetas de estructuras ocultas sobre estructuras superficiales | **Confirmado** | Prueba de oclusión por rayo cámara→ancla; también descarta lo recortado |
| Capas y planos de corte inconsistentes | Al combinar piel opaca + corte, el interior se ocultaba; la selección podía devolver geometría recortada | El ocultamiento bajo piel opaca se desactiva con cortes/regiones; la selección ignora lo recortado |
| Nervios y vasos demasiado simplificados | Confirmado (≈200 triángulos para vasos de 40 cm) | Presupuesto proporcional a la longitud (×1–4) en ambos paquetes |
| Triángulos degenerados | **863** encontrados | Eliminados (`tools/clean_packs.py`); 0 en la auditoría |
| Falta de nombres latinos | 1.047 de 1.652 piezas BP3D sin latín | +417 desde Terminologia Anatomica (vía Z‑Anatomy); cobertura del detalle: 80 % |
| Fichas sin información específica | Confirmado | Ficha universitaria con 18–27 campos y «Pendiente de revisión» explícito |
| Adaptación femenina | Confirmado | Rehecha (campo desde huesos + afín de vísceras + cabeza desde cráneo); advertencia en cada ficha |
| Filtro de piezas masculinas eliminaba el **intestino** de la mujer («in*testi*ne») | **Error nuevo encontrado** | Expresión corregida en app y pipeline |
| Atribuciones incompletas | — | Procedencia por pieza (FMA / Z‑Anatomy / esquemático) + inventario de licencias |
| Scripts poco reproducibles | Rutas fijas | `ATLAS_SOURCES`/`ATLAS_WORK`, `docs/PIPELINE.md`, `package.json` |
| Bloqueos al procesar modelos | Carga del detalle de una sola vez | Carga por tandas con porcentaje |
| Sin WebGL no había acceso al contenido | Confirmado (la app se detenía) | `NullViewer`: búsqueda, fichas, enfermedades y estudio siguen funcionando |
| Dependencia de Claude para la IA | Confirmado | IA opcional: desactivada / Claude / Ollama / compatible OpenAI |
| Sin reapertura offline verificable | Confirmado | Descarga del HTML completo desde la app + PWA con service worker (probadas sin red) |

## Fase 2 · Motor gráfico
Simplificación sin «sloppy», sombreado de fibras musculares a dos escalas (eje principal de cada músculo), perfiles Ligero/Equilibrado/Alto con recomendación automática, resolución adaptativa medida, recuperación del contexto WebGL, mapeo de tonos neutral y reflejo ambiental.

## Fase 3 · Catálogo y disección
Catálogo de 8 regiones con miniaturas renderizadas del propio modelo y filtros (sistema, sexo, profundidad, solo detalle); vista por región sin dibujar el resto; multiselección (botón o Ctrl/⌘+clic) con aislar/ocultar/transparentar; deshacer/rehacer (60 pasos); corte transversal, sagital, coronal y **oblicuo** orientable con aviso de «recorte visual»; vistas guardadas; pantalla completa; modo concentración; tema oscuro por defecto.

## Fase 4 · Offline e IA opcional
PWA (`dist/pwa/`), descarga del atlas completo desde la app, tutor conmutable con mensajes claros cuando no está configurado.

## Fase 5 · Estudio
Sinónimos y búsqueda por región, sistema, lado y función; ficha universitaria con procedencia y estado de revisión; cuaderno (notas, favoritos, listas, historial, capturas anotables); copia de seguridad validada; CSV para Anki; apuntes en Markdown; exámenes por sistema, región, errores, favoritos y listas; modo sin etiquetas; historial de exámenes; tiempo de estudio; panel visto/practicado/dominado con temas débiles, errores frecuentes, próximos repasos y objetivo diario; borrado total de datos.

## No incluido en esta versión
Ver `docs/LIMITACIONES.md` (fases 6+: histología, radiología, fisiología, biomecánica, embriología, topografía guiada, neuroanatomía de trayectos).
