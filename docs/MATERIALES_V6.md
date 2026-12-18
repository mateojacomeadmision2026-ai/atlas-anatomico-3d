# Materiales y luz

La clasificación en src/materials.js combina tipo, sistema y nombre original. La identificación de vasos, nervios y huesos tiene prioridad frente a términos de órganos próximos. La prueba de tejidos cubre ejemplos de esa ambigüedad. Los valores son convenciones didácticas. No son parámetros ópticos medidos.

| Tejido | Decisión gráfica | Límite de interpretación |
|---|---|---|
| Músculo, fascia, tendón | Rojo modulado, variación sutil y fibras en perfiles con detalle. Fascia y tendón conservan un tono más claro. | El eje principal es una aproximación, especialmente en músculos planos o penniformes. No representa fascículos disecados. |
| Hueso, diente, cartílago | Marfil, variación de rugosidad y microrelieve óseo. | La trama superficial no indica porosidad real. Los orificios dependen de la malla. |
| Cardiovascular | Arterias y venas diferenciadas, válvula y miocardio separados cuando el nombre lo permite. | La codificación cromática no mide oxigenación ni flujo. |
| Nervioso | Ganglios, meninges, cerebelo, tronco y médula diferenciados. | No se infieren trayectos ni microanatomía. |
| Vísceras y ojo | Variantes para estómago, páncreas, grasa y vejiga. Acabados de órgano y medios transparentes del ojo. | Identificación limitada a las piezas y metadatos originales. |

Luz hemisférica cálida con relleno frío, principal superior lateral, contraluz y luz de cámara. Salida sRGB con NeutralToneMapping. En Equilibrado y Nitidez se usa MeshPhysicalMaterial y un entorno de estudio generado localmente. Fluidez utiliza MeshStandardMaterial. Los cambios de perfil actualizan materiales de piezas y lotes.

En Nitidez se ensaya GTAO en reposo con normales de las superficies opacas, planos de corte y desactivación por coste superior a 80 ms tras calentar. La sincronización del controlador en las primeras muestras puede producir pausas. No se debe extrapolar su coste a una GPU Apple. Las capturas comparativas de Chromium emplean Automático sobre software. La captura WebKit muestra Equilibrado.
