# Limitaciones y trabajo pendiente (v5.1.0)

Lo siguiente **no está implementado** o lo está solo parcialmente. Se documenta para no simular funciones inexistentes.

## Fase 6 (parcial)
- **Histología, radiología y anatomía seccional: no incluidas.** Requieren imágenes reales con licencia verificada una por una (p. ej. Wikimedia Commons). Durante el desarrollo, la descarga desde Wikimedia quedó bloqueada en el entorno de trabajo a la espera de autorización del usuario; no se generaron imágenes artificiales ni se dejaron botones inactivos. Cuando se autorice, se añadirán como paquete con autor, licencia y enlace de cada imagen.
- **Fisiología:** son **esquemas educativos**, no simulaciones: las curvas (Wiggers, ECG, potencial de acción, volumen pulmonar) se dibujan con valores típicos, y las animaciones 3D (escala de pulmones, descenso del diafragma, colores por fase) son ilustrativas. El modelo no contiene el tejido de conducción cardíaco ni nefronas: se muestran en 2D. Pendientes: contracción muscular (sarcómero), sinapsis química, termorregulación y balance hídrico.
- **Topografía:** las líneas medioclaviculares y los planos subcostal, intertubercular y transumbilical son **aproximaciones** derivadas de referencias óseas del modelo, no las referencias clínicas palpadas. Pendientes: triángulos del cuello, dermatomas y miotomas (no hay datos de territorio con licencia en el proyecto).
- **Embriología:** esquemas 2D por etapas; no hay modelos 3D embrionarios con licencia compatible.
- **Biomecánica animada** (agonistas/antagonistas): pendiente; el modelo no tiene esqueleto articulado (rig).
- **Neuroanatomía de trayectos** (resaltado progresivo de un nervio desde su origen): pendiente; los datos de Z‑Anatomy contienen la jerarquía de ramos.

## Rendimiento (v5.1)
- Las optimizaciones de fluidez se midieron en Chromium **sin GPU** (SwiftShader): allí el coste dominante es la geometría (≈1,1 M triángulos en Ligero) y no representa un móvil real. La mejora de JavaScript por fotograma (≈20 → 4 ms al girar) y la eliminación de bloqueos largos en la carga sí son medibles; los FPS reales en iPhone/iPad/Android **no se han medido**.
- El perfil Ligero sigue dibujando el modelo completo con el nivel de detalle de v4.1; en teléfonos muy antiguos puede convenir desactivar «Modelo detallado» en Ajustes.

## Fidelidad visual (CORPUS 3D)
- **Cabeza, manos y pies ya estaban a la resolución de la fuente** (mediana 98–100 % de los triángulos originales): no existe más detalle real que recuperar con las fuentes abiertas actuales y no se aplicó subdivisión artificial. Mejorarlos exige mallas de mayor resolución con licencia abierta verificada, que no se han encontrado.
- Músculos pequeños de faringe y laringe (palatofaríngeo, estilofaríngeo, constrictores, tiroaritenoideo…) se conservaron con 720 triángulos: su superficie ya cumple el objetivo de 3,5 mm, aunque la arista media medida es de 4–5 mm por triángulos alargados. Candidatos a un ajuste fino posterior.
- **Materiales procedimentales**, no datos ópticos medidos: el tono, el brillo, la estriación y la porosidad son una aproximación visual educativa. Las fuentes no incluyen texturas fotográficas ni mapas PBR. La **dirección de las fibras** sigue el eje principal de cada músculo; la real varía (penniformes, en abanico).
- **Vientre, tendón y aponeurosis no se diferencian dentro de un mismo músculo**: las mallas de origen no separan esas regiones y no se inventaron sus límites. Sí se diferencian las piezas que la fuente ya trata como tendón o fascia.
- El iris es un patrón procedimental; no corresponde a un iris concreto.
- **Sin sombras proyectadas**: con 1,6 M triángulos el coste no se justifica; la profundidad se da con la oclusión ambiental (solo perfil Alto y solo si el equipo la soporta) y la oclusión de cavidades por vértice.
- La oclusión ambiental y el rendimiento **no se han medido en GPU real**: solo en un entorno sin GPU, donde se desactiva automáticamente.

## Modelos y visualización
- **Cortes**: son recortes visuales de mallas huecas, no secciones con tejidos rellenos (la app lo indica).
- LOD de dos niveles solo en las 252 piezas mejoradas (perfil Ligero). Sin carga modular por región: todo va en un paquete.
- **Modelo femenino**: adaptación geométrica del masculino para el detalle (no anatomía femenina original). Puede haber pequeños solapamientos con la piel en axilas, ingles y bajo las mamas al hacer la piel semitransparente.
- **Nervio vago derecho** (Z‑Anatomy): lateralidad dudosa, marcado «en revisión» y excluido de los exámenes.
- Regiones del catálogo: asignación geométrica por centroide respecto a referencias óseas; las estructuras que cruzan límites pueden quedar en la región vecina.
- **Comparación de dos vistas simultáneas** (p. ej. hombre/mujer lado a lado): no implementada (requiere un segundo contexto WebGL con su memoria).

## Contenido
- ≈20 % de las piezas detalladas siguen sin nombre latino verificado (se muestra «Pendiente de revisión»).
- Muchas piezas detalladas carecen de datos propios (drenaje venoso/linfático, variaciones, relaciones). Se marcan como **pendientes**; no se rellenan con texto inventado. Algunas fichas muestran la información de su conjunto, indicándolo explícitamente («Del conjunto «X»»).
- Ningún contenido ha sido **validado por profesionales**; el estado de revisión de cada ficha lo indica.

## Tecnología
- Web Workers: no se usan; la carga pesada se reparte en tandas en el hilo principal.
- El tutor con **Ollama / servidor compatible con OpenAI** se probó contra **servidores simulados** que implementan esas API, no contra un Ollama real. Requiere permitir CORS (`OLLAMA_ORIGINS`). Safari puede bloquear peticiones a `http://localhost` desde páginas `https`.
- El **enlace de claude.ai** siempre necesita internet para abrirse (lo sirve la plataforma y su visor no permite service workers). Una vez abierto, el atlas no hace ninguna petición de red. Para uso sin conexión: botón «Sin conexión» de la barra superior (guarda el HTML completo) o la PWA en tu propio hosting.
- **Pruebas**: todas en Chromium emulado (Playwright + SwiftShader, sin GPU). **No se probó en iPhone, iPad ni otros dispositivos físicos**; los tiempos medidos en ese entorno no representan el rendimiento real.
