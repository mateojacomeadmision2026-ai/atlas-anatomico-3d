# Prueba física pendiente · Safari y PWA

## Preparar

1. En la aplicación que ya usas, abre Estudiar → Cuaderno → Exportar copia (.json) y guarda el archivo en Archivos. No borres datos de Safari. Evita usar tu copia personal durante pruebas de estrés.
2. Abre la vista previa privada en Safari desde el mismo usuario que inició la revisión. La dirección de GitHub Pages sigue sirviendo la edición pública. Si la vista previa ha caducado, ejecuta la compilación desde la rama de desarrollo y sirve dist/pwa en una ruta de prueba HTTPS con acceso restringido. El service worker requiere un contexto seguro.
3. Espera a que aparezca el cuerpo y termine la carga de detalle. Comprueba que el control de detalle esté activo y el modo ligero para móviles antiguos apagado. Anota dispositivo, versión de iPadOS, navegador, hora, orientación, nivel de batería, ahorro de energía y temperatura ambiente aproximada. No hace falta aportar datos personales.
4. Pulsa la i de la esquina superior derecha. En Ajustes elige Automático, abre Diagnóstico de rendimiento, activa el monitor y pulsa Ejecutar prueba. No manipules el modelo durante la vuelta. Al finalizar, pulsa Exportar JSON y guarda el archivo en Archivos. Nómbralo por dispositivo, orientación, perfil y repetición.
5. Repite cinco veces tras una apertura nueva y cinco desde la misma sesión. Conserva el mismo tamaño de ventana y paneles. Repite en Máxima fluidez, Equilibrado y Máxima nitidez. Deja enfriar el dispositivo si cambia la respuesta. El ensayo integrado conserva la vista e incluye giro, acercamientos, corazón, opacidades, etiquetas, corte y restauración. Cambio de modelo, orientación, sesiones largas y relanzamiento requieren estos pasos manuales.

## Exploración y aprendizaje

- Gira con un dedo, amplía con dos y desplázate con dos. Prueba toque, doble toque y pulsación larga cerca de dedos, dientes y vasos. Comprueba que el gesto de pinza no deja una selección accidental y que el rótulo no apunta a una pieza oculta. Prueba un puntero externo o Pencil si el equipo lo permite.
- Compara cabeza, cuello, manos y pies en ambas orientaciones y con dos tamaños de multitarea. Abre la ficha del corazón, aísla el conjunto y selecciona componentes. Comprueba el foco, el acceso a cerrar, las áreas seguras y la legibilidad en ambos temas.
- Haz 20 cambios completos de modelo. Realiza después otra serie de cambios rápidos. Alterna 50 selecciones, 20 aislamientos y 30 cambios de sistema. Entra y sal de laboratorio, cuaderno y juegos. Oculta, deshaz, rehace, guarda una configuración, vuelve a abrirla y restablece la vista. Alterna entre Safari y otra aplicación.
- Ejecuta identificación, modo inverso y disección. Comprueba si se revela alguna respuesta antes de tiempo. Revisa el resultado por sistema. Guarda una nota de prueba y una captura, exporta una copia y comprueba la restauración en un perfil separado.
- Haz una sesión de 30 minutos con cambios de orientación y repetición de las mismas vistas. Anota recargas inesperadas, errores visuales, temperatura percibida, tiempo para recuperar nitidez y variación de rendimiento entre inicio y final. La memoria JS puede faltar en Safari. Deja ese campo sin valor.
- En Safari usa Compartir → Añadir a pantalla de inicio. Abre la instalación con red una vez y espera a que termine la instalación. Tras cerrar y reabrir prueba con modo avión, ambos modelos y detalle completo. La autenticación del entorno de vista previa puede condicionar el primer arranque. Repite en un alojamiento HTTPS de prueba sin intermediarios antes de aprobar Pages.

## Criterios

Objetivos de ingeniería para el A16, todavía sin medir. Giro normal de 50 a 60 FPS, complejo de 40 a 60 y al menos 30 en escenas exigentes cuando sea viable. Recuperación de nitidez inferior a 300 ms, respuesta visual al toque inferior a 100 ms y evitar tareas superiores a 50 ms. Comparar la mediana de las cinco ejecuciones y P50, P95 y P99 de intervalos. Un cronómetro alrededor del raycast solo cubre parte de la latencia. Para evaluar la primera respuesta visible y la restauración usar una grabación externa a frecuencia conocida y revisar fotogramas.

Registrar por separado iPad A16 e iPhone 16, Safari y aplicación instalada. No se recomienda aún un perfil específico para el A16. Antes de publicar se requiere resolver errores reproducibles, validar la integridad de los datos y obtener aprobación visual del propietario.
