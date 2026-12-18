# Continuidad de CORPUS 3D

1. Referencia de main c6ab4e9 compilada y medida. Inventario y fallos en BASELINE_V6.md. Se conserva el checkout de control para la comparativa. Próxima etapa, proteger la importación, caché y carga.
2. Importador de formato 1, catálogo, escritura recuperable, hash SHA-256 por recurso, generación de carga y salida agregada en test/. Compilación y 16 casos de importación aprobados. Siguiente paso, medir resolución y retirar la reducción fija.
3. Scale y diagnóstico en renderer/ y ui/. Cambio gradual, render bajo demanda, registro y prueba de órbita. La prueba unitaria de histéresis pasa. En el navegador, una lectura durante la recarga del cuaderno devolvió cero notas. Verificar tras el nuevo arranque.
4. Códec compartido, worker transferible con alternativa, índices de detalle adaptables y lotes estáticos. La primera serie con carga concurrente registró 75 llamadas, 1 textura y 4,9 ms de envío P50. No usar sus FPS para comparar. Siguiente paso, recuperar geometría original verificable.
5. Se contrastaron 3368 fuentes y se recuperaron 119 mallas. Auditoría de lateralidad 2700 piezas, 0 inversiones detectadas. Atribuciones y herramientas en assets y tools. Siguiente etapa, tejidos e iluminación.
6. Clasificación y paleta tisular, luz de estudio y detalle de fibras. Prueba de tejidos aprobada. Próxima etapa, entrada de puntero y encuadre.
7–8. Gestos, cámara orbital, selección de grupos, oclusión y modos de etiquetas. Prueba de arbitraje aprobada. Cuaderno verificado tras recarga, 12/12. Próximo paso, distribución adaptable.
9. Identidad CORPUS, controles separados del lienzo, barra de zoom, hojas y modo de concentración. En revisión visual con nueve tamaños. Siguiente paso, regiones y aprendizaje.
10. Regiones, bilateralidad, práctica inversa y disección en main.js, games.js y education/practice.js. El primer pase de integridad pasa 20/20. Última base compilada f09df28 más estos cambios. Siguiente paso, validar paneles y recapturar casos de carga asíncrona.
