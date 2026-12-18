# Rendimiento de CORPUS 3D

## Comparación aislada

[Serie 5.1](evidencia/antes.json) · [Serie 6.0](evidencia/despues.json). Mismo guion, Chromium 161 con Playwright, Linux x86-64, ANGLE con Mesa llvmpipe en Xvfb, cuatro CPU compartidas. Sin GPU física. Modelo masculino, capas musculares, perfil Ligero de la 5.1 y Automático resuelto a Máxima fluidez en 6.0. Ventana 1180 × 820 CSS, DPR de navegador 2 y tacto emulado. Sin otros ensayos de la batería en paralelo durante estas dos series. Una ejecución por versión. El entorno se reanudó antes de la segunda medición.

| Medida | 5.1 | 6.0 en desarrollo |
|---|---:|---:|
| Navegación local, primera / segunda (ms) | 2389 / 1597 | 2294 / 4301 |
| Modelo base listo, primera / segunda (ms) | 13 582 / 2292 | 2664 / 5097 |
| Detalle listo, primera / segunda (ms) | 26 456 / 10 142 | 10 800 / 10 677 |
| Visor CSS | 1180 × 820 | 1180 × 668 |
| Lienzo inicial y final | 1180 × 820 | 1475 × 835 |
| Lienzo durante el giro | 708 × 492 | 1475 × 835 |
| DPR inicial → giro → final | 1 → 0,6 → 1 | 1,25 → 1,25 → 1,25 |
| Intervalos de giro | 19 | 16 |
| FPS de software | 0,93 | 0,78 |
| P50 / P95 / P99 de intervalo (ms) | 1166,7 / 1599,8 / 1599,8 | 1533,3 / 1783,3 / 1783,3 |
| P50 / P95 / P99 de envío (ms) | 9,2 / 50,4 / 50,4 | 6,5 / 33,9 / 33,9 |
| Triángulos enviados, inicio | 1 059 863 | 1 517 414 |
| Triángulos enviados, giro y final | 1 059 863 | 1 390 888 |
| Llamadas en la vista inicial | 75 | 84 |
| Geometrías / texturas de Three.js al inicio | 234 / 151 | 242 / 0 |
| Heap JS al empezar (bytes) | 153 338 758 | 162 313 897 |
| Heap JS final (bytes) | 138 013 215 | 143 797 829 |
| Geometrías / materiales individuales del registro | 3559 / 3559 | 3559 / 3559 |
| HTML independiente (bytes) | 13 916 657 | 14 771 762 |
| Índice web (bytes) | 2 243 257 | 2 379 320 |
| Paquete de detalle principal (bytes) | 4 525 694 | 5 065 356 |
| Excepciones JS de la serie | 0 | 0 |

El ensayo de 20 segundos avanza 0,035 radianes por intervalo y registra la primera vista, un fotograma del movimiento y la vista al soltar. Con tan pocos intervalos no se completa una revolución. El recorrido extendido usa tiempo transcurrido para completar 360 grados. Los extremos P95 y P99 coinciden con el máximo en estas muestras cortas. Navegación y carga se miden desde Playwright al abrir un archivo local. La segunda apertura reutiliza el contexto. No cuantifican Internet, descarga por 4G ni el tiempo a la primera respuesta táctil.

El área dibujada durante el giro creció 3,54 veces. Se conservó el DPR inicial durante la serie. No se alcanzaron dos ventanas de doce muestras para ensayar otro DPR. La lógica de histéresis y reversión se ejercitó con entradas controladas. En hardware falta medir si conviene bajar escala y el tiempo hasta recuperar nitidez. La comparación de FPS empeora en esta máquina. El tiempo dentro del envío JS baja, pero incluye posibles esperas del controlador y solo cubre una parte del intervalo. Se observó un primer arranque más corto y una segunda apertura más lenta. No se atribuyen porcentajes de aceleración general a una muestra única.

La cifra 0 de texturas es el contador del renderizador para este perfil sin entorno. No significa consumo gráfico nulo. Los totales por sistema de los JSON cuentan también piezas de base sustituidas y auxiliares. El formato de detalle de 5.1 recortaba mallas durante la carga en Ligero. En 6.0 se mantienen índices completos y solo se cambia la representación de piezas elegibles. El número de triángulos enviado varía con el ángulo y el LOD. La recuperación de 163 238 triángulos en los activos se compara por separado en [Geometría](GEOMETRIA_V6.md).

## Reproducir

Instalar dependencias con npm ci y navegadores con npx playwright install chromium webkit. Para repetir el control, compilar c6ab4e9 en otro worktree y ejecutar el guion actual sobre los dos archivos. Con Mesa se necesita servidor X, llvmpipe y Chromium con ANGLE GL habilitado. Seleccionar un DISPLAY válido. Omitir ATLAS_MESA para el modo SwiftShader predeterminado del guion. No mezclar resultados de uno y otro backend.

```sh
git worktree add --detach ../control-corpus c6ab4e9
(cd ../control-corpus && npm install && npm run build)
npm ci
npm run build
export ATLAS_MESA=1 LP_NUM_THREADS=3
for salida in antes despues
do
  directorio=dist
  if [ "$salida" = antes ]; then directorio=../control-corpus/dist; fi
  archivo="$directorio/atlas-anatomico-3d-standalone.html"
  node test/benchmark.cjs "$archivo" "test-results/$salida" bench
  REPEATS=5 node test/benchmark.cjs "$archivo" "test-results/$salida" extended
  node test/benchmark.cjs "$archivo" "test-results/$salida"
  node test/webkit.cjs "$directorio" "test-results/$salida"
done
node test/benchmark.cjs ../control-corpus/dist/atlas-anatomico-3d-standalone.html test-results/antes switch
```

Para repetir el ciclo completo cinco veces, usar cinco directorios de salida distintos. El monitor integrado se abre desde Créditos y ajustes → Diagnóstico de rendimiento. La prueba recorre los escenarios automáticos y permite guardar JSON. Las instrucciones para arranques, orientaciones, cambio de modelo, recorridos prolongados y datos físicos están en [Pruebas en iPad](PRUEBAS_IPAD.md).

## WebKit

MiniBrowser de Playwright en Linux a 393 × 852 CSS, DPR de navegador 3. En el control se registraron 28 098 ms hasta el detalle y un ancho interno de 393 px. En el desarrollo se registraron 42 755 ms y 648 px, Equilibrado. El segundo ensayo compartió CPU con otras pruebas y se observaron dos mensajes Cannot load blob. Una [repetición instrumentada](evidencia/webkit.json) en WebKit 27.2 registró 28 508 ms, el mismo ancho de 648 px y Worker como último decodificador, sin excepciones de página. Se abrieron las 3559 entradas y se tocó Ajustes. El PNG de la vista inicial coincidió byte a byte entre las dos ejecuciones de desarrollo. No se calculan ganancias, FPS ni costes de Apple a partir de estas aperturas.

## Recorrido completo A–L

[Registro 5.1](evidencia/recorrido-antes.json) y [registro 6.0](evidencia/recorrido-despues.json). Ambos recorridos se ejecutaron con la misma configuración de ventana y motor, en paralelo a otras pruebas que compartían CPU. La contención varía. Los tiempos incluyen esperas de cámara, pasos del controlador y dos callbacks de animación de estabilización. Son observaciones de integración y no una medida aislada de velocidad gráfica.

Para los seis escenarios con cinco repeticiones se indican P50 / P95 en milisegundos. El P99 coincide con el máximo y con el P95. En los demás se da el único tiempo observado. La repetición de un enfoque ya alcanzado puede implicar un desplazamiento menor. Las dos series se completaron sin excepciones de página.

| Escenario | n por versión | 5.1 (ms) | 6.0 (ms) |
|---|---:|---:|---:|
| A · Primera apertura hasta detalle | 1 | 23 106 | 22 419 |
| B · Reapertura hasta detalle | 1 | 18 050 | 23 094 |
| C · Vuelta de 20 s más estabilización | 1 | 35 969 | 34 133 |
| D · Cabeza | 5 | 4573 / 6731 | 4983 / 6275 |
| E · Mano | 5 | 1565 / 2491 | 2863 / 3293 |
| F · Aislar corazón | 5 | 1067 / 1513 | 1013 / 1120 |
| G · Dos transparencias | 5 | 8338 / 10 394 | 7334 / 8923 |
| H · Desactivar y activar rótulos | 5 | 5268 / 6146 | 6653 / 8541 |
| I · Cambio al modelo femenino | 1 | 16 506 | 16 962 |
| J · Corte y restauración | 5 | 6548 / 11 895 | 8968 / 12 307 |
| K · Vertical y vuelta a horizontal | 1 | 8293 | 10 647 |
| L · Alternar capas y vistas durante al menos 60 s | 1 | 67 887 | 63 563 |

La vuelta completa sobre CPU ocupada registró 0,54 y 0,37 FPS. En L se completaron 15 y 13 pasos, respectivamente. El tiempo total de L depende de cuándo termina el último paso. No mide capacidad térmica ni sustituye la sesión prolongada de estudio. La serie de [estrés](evidencia/estres.json) aporta además 20 cambios completos sin red. Ver [resultados y protocolo](PRUEBAS_V6.md).

Los tamaños de archivo de la tabla aislada corresponden a la compilación medida. Tras ajustar el diagnóstico, los rótulos y la pista inicial, el HTML independiente tiene 14 773 261 bytes y el índice PWA, 2 380 819. Los seis paquetes mantienen el mismo contenido que en la medición de desarrollo.
