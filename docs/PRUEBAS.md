# Resultados de las pruebas — v5.1.0

v5.1: batería completa repetida tras las optimizaciones, todo superado (lateralidad 0 invertidas; auditoría 14/14; disección 9/9 ×2; estudio 12/12; sin conexión e IA 6/6, ahora con la PWA de modelos aparte; regresión sin errores ×2; laboratorio 15/15 ×2; 0 peticiones de red; exploración 6/6 ×2; oclusión ambiental; modelo femenino). Perfil de rendimiento: `test/perf.cjs` (JavaScript por fotograma al girar ≈4 ms; etiquetas ≈20 ms solo al detener la cámara; sin bloqueos > 500 ms al decodificar el detalle).

**Entorno:** Chromium (Playwright) con WebGL por software (SwiftShader), **sin GPU física**, en un contenedor Linux. Las vistas «móvil» emulan un iPhone 13 (viewport, toque, densidad de píxeles); **no son pruebas en un iPhone o iPad reales**. Ninguna prueba se ejecutó en dispositivos físicos.

Ejecutar: `bash test/run-all.sh` (resultados y capturas en `test-results/`).

| Batería | Archivo | Resultado |
|---|---|---|
| Datos: lateralidad y triángulos degenerados | `tools/audit_laterality.py` | 2.700 piezas con lado comprobadas · **0 invertidas** (tras 5 correcciones) · 1 en revisión · **0 triángulos degenerados** |
| Auditoría técnica | `test/audit.cjs` | **14/14** |
| Catálogo y disección — escritorio | `test/dissection.cjs` | **9/9** |
| Catálogo y disección — móvil emulado | `test/dissection.cjs … mobile` | **9/9** |
| Fichas, búsqueda, cuaderno, copias, Anki, exámenes, progreso | `test/study.cjs` | **12/12** |
| Sin conexión (PWA y descarga) e IA opcional | `test/offline-ai.cjs` | **6/6** |
| Laboratorio (fisiología, topografía, embriología) — escritorio | `test/labs.cjs` | **15/15** |
| Laboratorio — móvil emulado | `test/labs.cjs … mobile` | **15/15** |
| Peticiones de red con toda la red bloqueada (ambas versiones, recorriendo búsqueda, catálogo, enfermedades, estudio, laboratorio y ajustes) | `test/network.cjs` | **0 peticiones**, 0 errores |
| Regresión de funciones anteriores — escritorio | `test/dbg3.cjs` | Sin errores de JavaScript (búsqueda, fichas, juegos, cuestionarios, enfermedades, cambio de sexo) |
| Regresión — móvil emulado | `test/dbg3.cjs … mobile` | Sin errores de JavaScript |
| **Exploración (v5)** — escritorio y móvil emulado | `test/explore.cjs` | **6/6** en ambos: selección táctil con tolerancia (un punto de fondo a 4–6 px del borde selecciona con toque y no con ratón; ≈1–4 ms por toque), centrado en órbita (900 ms programados, llega al destino, nunca atraviesa el objetivo), fundido de sistemas con cambios rápidos y opacidad del usuario restaurada, transparencia inteligente (124 piezas que tapan al 7 % frente al 30 % del contexto), etiquetas sin solapes, sin errores |
| **Oclusión ambiental (v5)** | `test/ao.cjs` | Se calcula con la cámara quieta; coste medido ≈ 1,0–1,1 s por fotograma **sin GPU** → se desactiva sola (umbral 350 ms), sin errores |
| **Geometría (v5)** | `tools/audit_geometry.mjs` | 3.368 piezas comparadas con su fuente; ver `docs/AUDITORIA_GEOMETRIA_v5.md` |
| **Antes / después (v5)** | `test/compare-visual.cjs` | 8 vistas de v4.1 y v5 con la interfaz oculta en `test-results/visual/` (músculos, cara, ojo, ojo en corte, mano, tronco, cráneo, vísceras), sin errores en ninguna; revisión visual, no medición automática |
| Modelo femenino (v5) | `test/female-visual.cjs` | Carga 3.337 piezas detalladas con la geometría y materiales nuevos, sin errores; captura `test-results/visual/mujer-musculos.png` |

## Qué comprueba cada prueba (resumen)
- **Auditoría**: denominador de progreso estable (3.499 antes y después del detalle); lateralidad de las piezas corregidas y de todas las bilaterales cargadas; «corazón» visible en el buscador en modo detallado y seleccionado como conjunto de 28 piezas; sin etiquetas de órganos ocultos bajo la piel opaca; corte + capa de piel muestra el interior y la selección ignora lo recortado; mallas sin triángulos degenerados; cobertura de latín del detalle (80 %); modelo femenino sin piezas masculinas; arranque **sin WebGL** con aviso y fichas accesibles.
- **Disección**: 8 miniaturas reales del modelo; región Tórax sin dibujar estructuras de fuera; filtro por sistema; multiselección y aislamiento; deshacer/rehacer; corte oblicuo; guardar configuración; modo concentración.
- **Estudio**: búsqueda por epónimo y por función; ficha con 27 campos y «Pendiente de revisión» explícito; nota, favorito, lista y captura anotada; examen sin etiquetas registrado en el historial y etiquetas restauradas; panel visto/practicado/dominado; copia exportada, **archivo manipulado rechazado**, copia restaurada en un navegador limpio; CSV para Anki.
- **Laboratorio**: 10 procesos; el ciclo cardíaco aísla piezas reales del corazón y en la eyección colorea la válvula aórtica abierta y la mitral cerrada; los pasos, la pausa y la velocidad funcionan; los pulmones reales cambian de escala en la ventilación; todos los procesos resaltan piezas del modelo; al salir la escena queda igual que antes; en las 9 regiones el hígado aparece en el hipocondrio derecho y el apéndice/colon ascendente en la fosa ilíaca derecha (calculado sobre el modelo); planos superpuestos; pregunta de relación espacial corregida; embriología con aviso de esquema; enlace al embarazo cambia al modelo femenino.
- **Offline / IA**: PWA con service worker que **se reabre con el servidor apagado y la red desactivada**; HTML descargado desde la app (14,0 MB) que abre con toda la red bloqueada; tutor con API de Ollama y compatible con OpenAI contra **servidores simulados**; mensaje claro sin IA configurada.

## Mediciones (entorno emulado, no representativas de dispositivos reales)
- Carga completa del detalle (hombre): perfil Ligero 1,10 M triángulos en 4,7 s (con LOD); perfil Alto 1,63 M triángulos en 5,3–8,8 s en SwiftShader (v4.1: 1,10 M en 4,8–5,5 s).
- Tamaño: `atlas-anatomico-3d-standalone.html` 13,9 MB (v4.1: 14,7 MB).
- No se publican FPS ni memoria: en un entorno sin GPU no son significativos. La app mide el intervalo real entre fotogramas al girar y lo muestra en Ajustes → Calidad gráfica.

## Incidencias encontradas durante las pruebas y corregidas
- v5: **la importación de una copia podía perder los datos** al recargar (también en v4.1, intermitente). Corregido con respaldo en IndexedDB; `test/study.cjs` 12/12.
- v5: la transparencia inteligente no se recalculaba al detener la cámara (el bucle de render se dormía antes); corregido.
- v5: la primera medición de la oclusión ambiental incluye compilar shaders y la desactivaba injustamente; ahora no cuenta.
- Laboratorio: la primera asignación de órganos por centroide dejaba el hígado fuera del hipocondrio derecho y mostraba ganglios del codo en el abdomen; se cambió a proporción de superficie y se limitó al ancho de la parrilla costal. Las preguntas de relaciones emparejaban piezas lejanas y de sistemas distintos; ahora solo pares cercanos del mismo sistema.
- El filtro de piezas masculinas eliminaba piezas del **intestino** en el modelo femenino («in*testi*ne»).
- La versión de artefacto abierta como archivo suelto fallaba por no tener `<body>`.
- El efecto translúcido (desenfoque) es muy costoso sin GPU: se desactiva automáticamente con renderizado por software.

## Pendiente de probar
- Dispositivos físicos (iPhone, iPad, Android, equipos modestos), **GPU real** (coste de la oclusión ambiental y de los materiales físicos), lectores de pantalla reales, Ollama real.
- Validación anatómica por profesionales de las piezas re‑empaquetadas (la geometría procede de las mismas fuentes, pero no ha sido revisada por especialistas).
