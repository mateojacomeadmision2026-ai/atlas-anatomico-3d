# Renderizado, interacción y detalle

## Resolución

El DPR máximo es el menor entre el del dispositivo, el límite del perfil y el correspondiente a seis millones de píxeles del visor. Este último es un límite de ingeniería, no una medición de la memoria libre. Los límites son 1,25 para Máxima fluidez, 1,65 para Equilibrado y 2 para Máxima nitidez. El modo simplificado heredado recorta a 1 y prescinde de detalle si se activa explícitamente. Automático comienza en Equilibrado o en Fluidez para renderizado por software reconocido. No se deduce la capacidad de un iPad por el tipo de puntero.

La escala utiliza medianas de doce intervalos durante el movimiento. Dos ventanas por encima de 28 ms activan un ensayo de seis puntos porcentuales. Si no mejora un 5 % en la siguiente ventana se revierte y se bloquean nuevos descensos. El mínimo relativo es 0,82, con suelo de 1 cuando el techo lo permite. Dos ventanas por debajo de 19 ms permiten recuperar escala. Al concluir la interacción se restaura el máximo del perfil. Se apaga el microdetalle durante el movimiento y se pospone GTAO. El coste de los cambios de tamaño requiere medición en Safari.

## Geometría

- Se mantienen índices completos, normales, identidad y geometría para el raycast. El worker usa MeshoptSimplifier en las piezas con presupuesto previo y conserva bordes. La simplificación debe reducir el coste al menos un 6 % y respetar el presupuesto mínimo. No se añade un paquete de LOD a la distribución.
- Dos niveles de detalle por pieza elegible, además de los modelos progresivos base. Se conservan a máxima resolución huesos, nervios, vasos y elementos pequeños. El umbral de tamaño proyectado se ajusta por DPR, distancia, perfil y movimiento lento. Los límites distintos de entrada y salida reducen saltos. Se excluyen regiones, aislamientos, cortes y resaltados del descenso.
- Los lotes estáticos por tejido, sistema y capa comparten atributos y un índice dinámico. Las excepciones de color, opacidad, selección y desplazamiento se dibujan por separado. Se reduce la dependencia de texturas auxiliares de BatchedMesh. Los índices y atributos duplicados aumentan la memoria CPU potencial. Las geometrías originales conservan el raycast de máxima resolución.
- El nivel alternativo se genera al cargar. No hay cuatro resoluciones por pieza, streaming regional, transición geométrica continua ni garantía topológica para cada malla simplificada. El aumento del paquete de detalle proviene de recuperar las fuentes. Para evaluar un precálculo conviene medir también el coste de almacenamiento de índices y su descarga.

## Interacción y consumo

Se programan fotogramas ante cambios, animación, amortiguación, pulso breve o efectos pendientes. La cámara reserva los márgenes de paneles y recalcula la proyección al cambiar de tamaño. La selección usa coordenadas CSS locales, rayos de tolerancia si falla el central y el plano de corte. Un dedo gira, dos desplazan o acercan. Se descartan gestos múltiples o cancelados para la selección. Doble toque centra y pulsación prolongada abre la ficha donde corresponde.

Los rótulos usan anclas sobre la pieza, rayos contra posibles oclusores, densidad por escala y exclusión de los controles. Se ocultan al girar y en examen. Hay modos de selección, esenciales, ampliadas, ocultas y examen. Nombres largos pueden limitarse a dos líneas. La ficha conserva el nombre completo.

Se desechan lotes, materiales, geometrías, recursos de superposición y pasadas de posprocesado. Los workers terminan y se revocan sus URL. El visor conserva el entorno generado para reutilizarlo. Al perder el contexto espera su restauración y reconstruye el entorno y los efectos. La liberación efectiva de VRAM depende del controlador.
