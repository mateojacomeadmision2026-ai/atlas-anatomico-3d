# Arquitectura de CORPUS 3D

Se conserva el contrato de la aplicación 5.1. La compilación con esbuild y el archivo de dependencias fijadas producen scripts autocontenidos sin importar módulos por HTTP. La PWA resuelve los paquetes desde su propia ruta. El HTML independiente incluye los seis paquetes como texto base64. Los dos usan el mismo visor.

| Responsabilidad | Archivos | Decisión |
|---|---|---|
| Orquestación | src/main.js, src/nullviewer.js | Conservar claves, navegación, búsquedas y acceso al texto cuando WebGL falla. La aplicación aún concentra paneles, historial, catálogo, adaptación femenina y exámenes en main. |
| Datos | src/data, assets, src/procedural.js | Separar identidad, geometría, relación pieza–conjunto y procedencia. Los sistemas y el contenido académico se conservan. |
| Carga | src/core/packs.js, src/renderer/codec.js, src/renderer/worker.js, src/workers/decode.js | Descargar por generación, anular la carga anterior, validar antes de consumir y transferir arreglos decodificados. Alternativa síncrona si no se permite el worker. |
| Renderizado | src/scene.js, src/renderer/lod.js, src/materials.js | Cámara, luces, memoria, mezclas, cortes y selección. Índices de resolución alternativa sin cambiar identificadores. |
| Entrada y presentación | src/interaction/gestures.js, src/ui/labels.js, src/ui.css | OrbitControls y reconocimiento de toques. Etiquetas HTML con líneas SVG, paneles y espacio reservado. |
| Estudio | src/education/practice.js, src/games.js, src/labs.js, src/notebook.js | Práctica, juegos, laboratorio y persistencia local. |
| Datos del usuario | src/core/validation.js, src/notebook.js | Esquemas de formato 1, catálogo y diario de restauración. |
| Medición | src/renderer/performance.js, src/ui/diagnostics.js | Medición local, percentiles, prueba cancelable y exportación bajo demanda. |
| Distribución | tools/build.mjs, src/workers/offline.js | Manifiesto de integridad y precarga independiente por ámbito. |

## Ciclo de vida

Una intención de cambio cancela las descargas y el decodificador anterior. El modelo base se muestra antes del detalle. Las operaciones asíncronas verifican la generación antes de combinar resultados. La preparación del detalle cede tiempo entre piezas. El ajuste femenino, las normales, los atributos y la creación de objetos Three.js siguen usando el hilo principal. La PWA espera al evento de modelo cargado antes de iniciar la instalación. La primera apertura requiere conexión hasta que termine el precacheo.

Se conserva el accesorio opcional de IA y la compatibilidad con el formato de copia. El uso normal del atlas y el diagnóstico no requieren IA. No hay una migración de framework ni una conversión a un servicio remoto.
