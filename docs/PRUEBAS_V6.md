# Verificación de CORPUS 3D

## Entorno y reproducción

Se usaron navegadores de Playwright, perfiles temporales de prueba sin datos personales y Linux con renderizado por software. Las pruebas de IA hablan con servidores simulados en localhost. Se utilizaron Chromium y el MiniBrowser de WebKit. La ejecución real en Safari, el iPad A16 y el iPhone 16 sigue pendiente.

```sh
npm ci
npx playwright install chromium webkit
npm run build
bash test/run-all.sh
node test/practice.cjs
node test/v6.cjs test-results/long --stress
mkdir -p test-results/webkit
node test/webkit.cjs dist test-results/webkit
node tools/prepare-pages.mjs
```

En este entorno se usaron DISPLAY de Xvfb, LP_NUM_THREADS=3 y NODE_OPTIONS=--require=$PWD/test/mesa.cjs para sustituir los argumentos de SwiftShader por ANGLE GL con llvmpipe en Chromium. La variable PLAYWRIGHT_BROWSERS_PATH apuntaba a los binarios instalados para el proyecto. El ejecutor devuelve error si cualquier grupo falla. No confundir capturas de navegador con uso en un equipo físico.

## Control y correcciones

- La ejecución original de 5.1 podía terminar con código 0 tras fallar otras órdenes. La auditoría de lateralidad dependía de un directorio ajeno al proyecto. Con la raíz corregida se verificaron 2700 piezas. Los controles de SwiftShader pasaron 14/14. En otro pase con Mesa, la auditoría observó solo la base femenina y registró 13/14. El resto de la batería de referencia recorrió disección, cuaderno, caché, IA simulada, navegación, laboratorios, acceso local, cámara, AO y geometría femenina.
- En la primera ejecución de desarrollo se agotó una espera de 300 s tras reabrir la PWA sin conexión. La repetición instrumentada cargó el archivo descargado con sus seis paquetes. El entorno de ejecución se interrumpió durante la batería y se reinició completa. Se conservan aquí los resultados de la repetición y se señala el fallo inicial.
- Una prueba de estrés inicial comparaba el total femenino con el detalle. Se corrigió para exigir ambas cantidades por separado. La prueba educativa leía el encabezado convertido a mayúsculas por CSS. Se comprueba su contenido, su visibilidad y la existencia de resultados. Se ajustaron la espera de recarga del cuaderno y la prueba de desactivación de oclusión al umbral efectivo de 80 ms.
- En la inspección de los nueve tamaños se corrigieron dos interferencias de rótulos con la interfaz. El registro de estrés también reveló que Ajustes podía dejar 44 px de alto para la prueba integrada en una ventana de 820 × 700. Se limitó la altura de las hojas. El diagnóstico ahora aparta los paneles mientras mide y conserva el tamaño del visor de la prueba en el JSON.

## Casos adicionales

| Caso | Resultado observado |
|---|---|
| [Pruebas unitarias](evidencia/unidad.log) | 23/23, incluidas validación, gestos, escala, tejidos, práctica, actualización de cachés, HTTP incompleto y protección de otros ámbitos. Los tres últimos casos de caché se ejecutaron al ampliar las 20 pruebas iniciales. |
| [Compatibilidad y cuota](evidencia/compatibilidad.log) | La copia creada por el estudio de 5.1 se importó y reexportó en un contexto desechable sin WebGL, conservando 11 secciones y una captura. Se permitió el incremento del tiempo de estudio. Al simular un fallo de cuota en notas se revirtieron el progreso y las capturas. |
| [Prácticas](evidencia/practica.json) | 144 piezas de mano izquierda, dos lados del masetero, cinco respuestas de identificación inversa, puntuación por sistema, retirada en disección y restauración. Se activaron materiales físicos a DPR 1,5 y estándar a 1,25. Las respuestas fueron inyectadas por la prueba para verificar lógica y controles. |
| [Estrés](evidencia/estres.json) | Servidor local bajo /atlas/. Ráfaga de 20 cambios y otros 20 completos sin red ni servidor disponible. 50 selecciones, 20 aislamientos, 30 cambios de sistema, 6 aperturas de paneles y 6 de laboratorio. Tres tamaños, pérdida y restauración de WebGL, cero fotogramas nuevos en reposo durante 1,3 s. |
| [Ventanas](evidencia/ventanas.log) | Nueve tamaños, sin desbordamiento de página ni barra y sin cruces de cajas en la vista probada. [Comparar imágenes](COMPARATIVA_VISUAL_V6.md). |
| WebKit | Se abrió el detalle y el control de ajustes respondió al toque a 393 × 852 y DPR de navegador 3. El último decodificador registrado fue Worker pese a dos mensajes de consola sobre blob. [Registro](evidencia/webkit.json) y [Ajustes](evidencia/ajustes-webkit.webp). |

El ensayo largo observó 3559 entradas masculinas, de ellas 3368 de detalle, y 3537 femeninas, de ellas 3337 de detalle. En las 20 alternancias se mantuvieron 242 o 244 geometrías de Three.js, respectivamente, y cero texturas contabilizadas con ese perfil. Se usaron índices de menor resolución en 199 o 198 piezas del encuadre de prueba. El heap alcanzó 322 805 696 bytes y volvió a 158 725 630 en la última alternancia. No se demuestra estabilidad de memoria nativa, VRAM o sesiones de horas. La selección táctil coincidió con el rayo central en la pieza fma7487. El cálculo de la intersección tardó 123,5 ms durante la carga concurrente del entorno. Este caso excede por sí solo el objetivo de respuesta visual de 100 ms.

Se verificó el rechazo de una entrada binaria averiada con 503 sin conexión, el botón Reintentar al recuperar la red, la decodificación sin Worker y la persistencia de la caché vecina. La prueba de actualización de varias generaciones y rechazo de HTTP erróneo usa eventos simulados. El ensayo del navegador efectúa instalación, desconexión, corrupción de CacheStorage, nueva carga y recuperación reales.

La compatibilidad puede repetirse con `node test/compatibility.cjs ../control-corpus/test-results/copia.json` tras ejecutar study.cjs en el worktree 5.1. Usar únicamente una copia de prueba sin datos personales. Los archivos de copia y capturas del cuaderno no se incluyen en el repositorio.

En la [verificación posterior del diagnóstico](evidencia/v6.json) se canceló la primera medición y se ejecutó una segunda hasta exportar [el informe](evidencia/monitor.json). En una ventana de 820 × 700, el visor pasó de 44 px de alto durante el primer ensayo a 444 durante la prueba corregida y 222 tras reabrir el panel. El campo prueba.visor del informe recoge el tamaño de la medición. Los campos raíz corresponden a lo visible al exportar. La serie larga de cambios de modelo fue anterior a la corrección del panel. La verificación posterior repitió los casos con dos alternancias completas, además de la ráfaga de 20.

El control adicional con `node test/phone.cjs` abrió un examen sin etiquetas por defecto mediante toques y revisó la ficha clínica. Los cuatro rótulos ocupan una, una, dos y dos líneas. Se conserva el nombre accesible en cada control. Las capturas adicionales figuran al final de la [comparativa](COMPARATIVA_VISUAL_V6.md). La batería recoge los cambios de forma incremental. Las capturas A–L y la prueba de estrés larga preceden a las correcciones finales de interfaz.

## Aceptación de la versión de desarrollo

| Criterio solicitado | Estado | Evidencia y alcance |
|---|---|---|
| Compilación | Aprobado | npm ci y build en un árbol independiente en b234ab6 y c3da5da. Igualdad binaria del fragmento y de los 12 archivos de Pages. |
| Errores críticos de JavaScript | Aprobado en las rutas probadas | [Auditoría](evidencia/auditoria.json) 14/14. WebKit con avisos de blob, sin excepciones de página. |
| Preservación de estructuras | Aprobado en inventario | 3368 detalles masculinos, 3337 femeninos, 28 piezas del corazón. [Lateralidad](evidencia/lateralidad.json). |
| Preservación de datos | Parcial | Ida y vuelta de copia y cuota probadas. Pendiente interrupción física durante la escritura y uso entre pestañas. |
| Regresiones | Parcial | [Escritorio](evidencia/regresion-escritorio.log) y [móvil](evidencia/regresion-movil.log) sin errores de página. Regresión de intervalo de giro en software documentada. |
| Aislamiento del worker | Aprobado en pruebas | Espacio por ámbito, caducidad selectiva y respuesta 503, caché vecina intacta. |
| Validación de copias | Aprobado en casos cubiertos | [Cuaderno y estudio](evidencia/results-study.json) 12/12, importación válida, corrupta y fallo de escritura. |
| Tacto emulado | Aprobado | Playwright en Chromium y toque en Ajustes en WebKit. |
| Recuperación de nitidez | Parcial | Mismo DPR antes y después. La serie corta no activó un descenso. Pendiente medir latencia al soltar en hardware. |
| Resolución adaptativa | Parcial | Escala, histéresis y reversión comprobadas con datos controlados. Pendiente beneficio real en Apple. |
| Etiquetas | Aprobado en muestra | Cero cruces de cajas en los nueve tamaños. Ver también [exploración móvil](evidencia/explore-movil.json). |
| Materiales | Aprobado en muestra | Clasificación, prueba de perfiles y revisión de capturas. |
| Iluminación | Parcial | Inspección visual en software. [GTAO](evidencia/ao.json) se desactiva solo al medir 2370 ms. Falta GPU física. |
| Interfaz iPad y iPhone | Parcial | Emulación de ventanas, táctil y WebKit. Pendientes Safari y multitarea reales. |
| Paneles | Parcial | Ficha, examen, ajustes, diagnóstico y nueve ventanas revisados. Sin cobertura exhaustiva de ventanas divididas. |
| Selección precisa | Parcial | [Exploración de escritorio](evidencia/explore-escritorio.json) y móvil con tolerancia de 6 y 4 px. Faltan casos clínicos profundos. |
| Offline | Aprobado en Chromium | [Seis comprobaciones](evidencia/results-offline-ai.json), [HTML sin red](evidencia/red-sin-peticiones.log) y recuperación. Pendiente PWA instalada en Safari. |
| Benchmark | Aprobado como herramienta | Recorrido externo A–L, monitor local, cancelación y exportación. |
| Pruebas anteriores | Ejecutadas | También [laboratorio de escritorio](evidencia/results-labs.json) y [móvil](evidencia/results-labs-movil.json), 15/15 en cada uno. |
| Nuevas pruebas | Ejecutadas | Unitarias, caché, estrés, interacción, práctica, cuota y vistas adicionales. |
| Comparaciones | Aprobado | 33 pares. Los controles del visor cargaron todas las parejas con dimensiones coincidentes. |
| Licencias | Parcial | Créditos preservados y fuentes revisadas. Pendientes las auditorías señaladas por el proveedor. |
| Limitaciones | Documentadas | [Científicas y técnicas](LIMITACIONES_V6.md). |
| Resultados en dispositivos | Pendiente de validación física | [Protocolo de iPad](PRUEBAS_IPAD.md). |

**Decisión de publicación.** Se conserva la edición estable. No hay evidencia para aprobar una mejora de fluidez en el A16 ni para considerar esta compilación estable.

## Cierre de la batería

[Resumen de los 17 grupos](evidencia/bateria.log). Resultado de bash test/run-all.sh en la segunda ejecución completa, **17 de 17 superados**, salida 0. Incluye los 20 casos unitarios de aquel pase. Se volvieron a ejecutar con las tres pruebas nuevas de caché, 23/23. Son recuentos solapados. [Último control de la aplicación](evidencia/control-final.json) y [última exportación del monitor](evidencia/monitor-final.json). Las pruebas de práctica, compatibilidad con 5.1, teléfono, WebKit, estrés largo y recorridos comparativos se ejecutaron por separado.

## Primer arranque de la compilación de revisión

Después de la batería se desplazó la indicación inicial para despejar los pies. En c3da5da se hizo una prueba específica con [test/welcome.cjs](../test/welcome.cjs) sobre el sitio preparado. Se abrió el atlas por toque, se esperó al control del service worker y se comprobaron 3559 entradas y nueve recursos en caché. La pista quedó a la izquierda sin cruzarse con las etiquetas ni las herramientas en [1180 × 820](evidencia/inicio-1180.webp) y [393 × 852](evidencia/inicio-393.webp). No se registraron excepciones de página. Los 17 grupos corresponden al pase anterior a ese ajuste.
