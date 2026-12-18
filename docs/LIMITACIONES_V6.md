# Límites y trabajo de validación

## Científicos

- Material educativo, sin uso diagnóstico. La resolución de una superficie no certifica la posición de los órganos, el grosor de un vaso ni la continuidad de un nervio. Las referencias no representan la diversidad de cuerpos humanos. Las simulaciones y lesiones esquemáticas conservan su carácter ilustrativo.
- El detalle femenino se ajusta espacialmente desde el masculino. Las piezas exclusivas masculinas se excluyen y los órganos reproductores de referencia proceden del modelo de base HRA. El encaje, la pelvis y los límites de órganos requieren revisión especializada.
- Se recuperaron 119 mallas de referencia según pruebas de caja, conectividad y aristas. No se rehicieron todos los órganos ni se añadió una fuente para las doce regiones. La mano y la superficie del corazón conservan contornos angulosos en ampliación. Los planos recortan mallas, a veces abiertas. Las superficies internas no equivalen a cortes histológicos o radiológicos.
- El auditor de lateralidad revisa 2700 piezas. Se conserva la reserva sobre el vago. Las mallas hifi auditadas no mostraron caras degeneradas, pero el ensayo en el navegador anotó 24 caras de área casi nula en v6 frente a 20 en el control Ligero. Comprobar cuantización y topología antes de corregirlas. La auditoría del navegador encontró nombre latino en 2691 de las 3368 piezas detalladas masculinas.
- Los colores, luces, rugosidades, fibras y microrelieve son ilustrativos. Las regiones y algunos emparejamientos dependen de reglas geométricas o de metadatos. La exclusión de entradas marcadas en revisión no valida todo el banco de preguntas. Revisar distracciones ambiguas, accesibilidad de estructuras profundas y contactos entre mallas con docentes.
- Los avisos de licencia y atribución se conservan. Hay auditorías de procedencia pendientes en la distribución Svitylo. Ver [modelos y licencias](MODELOS_Y_LICENCIAS.md).

## Técnicos

- Chromium y WebKit de Linux con renderizado por software. Sin Safari real, GPU física, iPad A16, iPhone A18, Pencil, medida de batería, presión térmica o VRAM. WebKit rechazó dos URL de worker blob al abrir el archivo local y usó el decodificador alternativo. Comprobar también el worker servido por HTTPS en Safari.
- La serie aislada de giro produjo menos FPS en software y aumentó la mediana del intervalo. También aumentaron la resolución interna, las llamadas, los triángulos visibles y el heap inicial. La mejora de tiempo de envío JS y el coste de texturas deben evaluarse por separado. La prioridad pendiente es medir en un dispositivo real antes de cambiar el perfil recomendado.
- Dos niveles por pieza elegible y carga progresiva global. Sin descarga bajo demanda por vecindario ni validación topológica exhaustiva del LOD. El tamaño de los índices se paga en RAM. El motor todavía realiza trabajo de geometría en el hilo principal.
- Las capturas no cubren todas las ventanas, temas, combinaciones de paneles ni condiciones de luz. Rótulos muy largos pueden truncarse, las líneas pueden cruzarse y la selección por proximidad requiere evaluación con dedos reales. No hay auditoría completa de VoiceOver, navegación por teclado o contraste WCAG.
- El almacenamiento de Safari puede purgarse. Guardar copias externas. La recuperación entre IndexedDB y localStorage depende del diario y no equivale a una transacción nativa entre bases. El modo sin conexión requiere una primera carga completa en el mismo origen.
- La precarga verifica hashes incluso en caché y añade trabajo al arrancar. El visor integrado y el procedimiento externo cubren escenarios complementarios. El monitor no mide por sí solo el tiempo desde el contacto físico hasta la emisión de luz en pantalla.
