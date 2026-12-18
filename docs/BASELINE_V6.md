# Referencia de CORPUS 3D 5.1.0

Se partió de main limpia, c6ab4e9572cbbadb25e82c265484c62a68b59f53. GitHub Pages indica gh-pages en /, d59f7693180efdc19a75b08ce39faa205cf68edf. El HTML web compilado coincide con el objeto publicado dd86f289bb3d9b1e04bcad18667cd0e843106fcb. La rama de trabajo es feature/corpus-3d-v6.

## Medición inicial

[Datos crudos y triángulos por sistema](evidencia/antes.json). Chromium 161, Playwright, Linux, ANGLE Mesa llvmpipe, cuatro CPU compartidas, sin GPU física. HTML local a 1180 × 820 CSS con DPR del navegador 2 y tacto emulado. Una serie de 20 s, con 19 intervalos. El primer arranque usa una página nueva, el segundo vuelve a abrir el archivo en el mismo contexto. No miden descarga de Internet.

- Navegación 2389 ms, primer modelo con cargador oculto 13 582 ms, detalle y cámara en reposo 26 456 ms. Segunda apertura 1597 / 2292 / 10 142 ms.
- Registro masculino de 3559 estructuras, geometrías y materiales individuales, incluidas bases sustituidas. 3368 de detalle. GPU lógica de Three.js con 234 geometrías y 151 texturas. 75 llamadas y 1 059 863 triángulos dibujados. Heap JS al inicio de la órbita 153 338 758 bytes, sin medición de VRAM.
- DPR 1 → 0,6 → 1, lienzo 1180 × 820 → 708 × 492 → 1180 × 820. Media 0,93 FPS, P50 / P95 / P99 del intervalo 1167 / 1600 / 1600 ms. Tiempo JS dentro del envío al renderer 9,2 / 50,4 / 50,4 ms, incluye posibles esperas del controlador. Los intervalos superiores a 500 ms quedaban fuera del adaptador. Cero excepciones de página durante la serie.
- HTML independiente 13 916 657 bytes, fragmento 13 916 486, index 2 243 257. Paquetes en bytes, hombre base 322 028 y completo 1 059 787, mujer 334 993 y 1 116 432, detalle 4 525 694 y Z 1 396 243.
- En la captura anterior, la barra de capas oculta la cara y las herramientas tapan los pies. El perfil se decide por tipo de puntero, sin observar el rendimiento. El bucle recorre todas las piezas aun sin selección y conserva un RAF en reposo. La recompilación y las cargas sucesivas compiten con el primer dibujo. No se ha aislado el coste GPU por etapa.
- npm install y npm run build correctos. El guion original ignoró fallos de navegador ausente y una ruta Python absoluta. Con --root se comprobaron 2700 lateralidades, sin inversiones ni degenerados en el paquete hifi previo al códec. Chromium con SwiftShader pasó 14/14 comprobaciones de auditoría y detectó 20 caras de área casi nula tras cuantizar en Ligero. Se repite la batería sobre una copia inalterada en paralelo a la rama. Véase PRUEBAS_V6.md para el cierre.
