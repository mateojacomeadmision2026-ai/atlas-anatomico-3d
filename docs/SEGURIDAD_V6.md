# Integridad de los datos y funcionamiento sin conexión

## Copias

Se mantiene el formato 1, las claves atlas3d.* y la base atlas3d de IndexedDB. Las secciones de preferencias son opcionales. El importador analiza el contenedor, las claves permitidas, tipos, rangos, fechas, listas, tarjetas, resultados, vistas, identificadores del catálogo, coordenadas y límites de tamaño. Verifica las firmas de JPEG y PNG y decodifica cada captura antes de escribir. Se rechazan claves reservadas, tipos inesperados, capturas duplicadas y copias incompletas. La compatibilidad verificada cubre las muestras automatizadas, no todas las copias históricas posibles.

Una restauración sustituye las secciones incluidas y añade o actualiza capturas por identificador. Exportar primero el estado actual. Las capturas y el diario se escriben en una transacción. Si falla localStorage se revierte la secuencia y se aborta la transacción. Un diario confirmado se comprueba de nuevo en el arranque y se retira al terminar. No existe una transacción única entre ambas APIs del navegador. Un cierre forzado, dos pestañas escribiendo o la limpieza del almacenamiento por el sistema exigen conservar una copia externa.

La vista previa y GitHub Pages tienen orígenes distintos. El progreso no migra automáticamente. No incluir copias personales, claves ni capturas privadas en Git. El informe de rendimiento se descarga localmente y no contiene notas ni identificadores personales. El tutor externo solo debe activarse con un proveedor de confianza.

## Aplicación web

El nombre de caché incluye el ámbito absoluto, la versión y una huella de la compilación. El worker solo procesa GET del manifiesto local. La ruta inicial de navegación se asocia a index.html. Verifica estado, redirecciones y SHA-256, borra entradas inválidas de su caché y reintenta por red. Sin una copia válida devuelve 503. No devuelve HTML por un binario ni intercepta las API del tutor. La instalación anterior sigue activa si falla la nueva. No se fuerza la sustitución de pestañas abiertas. En la activación se eliminan solo versiones del propio prefijo. Las cachés heredadas con otro nombre se dejan intactas.

Se comprueba gzip en el cliente y SHA-256 cuando Web Crypto está disponible. La PWA requiere HTTPS o localhost. El HTML autocontenido funciona desde un archivo sin service worker. Su descarga desde la PWA requiere red porque no se duplica el HTML de 14 MiB en el precacheo. Los hashes protegen la integridad frente a daños y mezcla de versiones. No sustituyen la confianza en el origen que sirve HTML y manifiesto.
