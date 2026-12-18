# Geometría y trazabilidad

[Inventario por pieza](evidencia/piezas.csv) · [Cambios con desviación máxima de caja en mm](evidencia/recuperadas.json). Las columnas de resolución son triángulos. La reducción es origen menos v6. Los nombres reflejan los intercambios de lateralidad. Los componentes y aristas abiertas son señales para inspección, sin asumir que sean defectos.

Se recuperaron 163 238 triángulos en 119 piezas del modelo de referencia (92 de la cabeza, 25 del cuello y 2 de las manos según las regiones del auditor). Hay 1 793 950 triángulos en los 3368 detalles. Incluye esfenoides, maxilares, atlas, axis, dientes y músculos cervicales. Sin subdivisión. Se usa la malla GLB de origen soldada y cuantizada si mejora la resolución, conserva la caja a 1,5 mm, no añade fragmentos detectados por dropStrays ni aumenta aristas abiertas, no manifold o de orientación conflictiva. Se mantienen cinco intercambios de nombres y la reserva sobre el vago. Las bases, procedimientos y el ajuste femenino mantienen sus fuentes anteriores.

Para reproducir, partir de los paquetes de c6ab4e9 con las herramientas actuales y los paquetes npm de PIPELINE.md extraídos en ATLAS_SOURCES. Crear ATLAS_WORK/z y ejecutar desde la raíz (variables exportadas).

```sh
node tools/z-extract.mjs "$ATLAS_SOURCES/svitylo/package/releases/1.2.0" "$ATLAS_WORK/z/zdump"
PACK_SUFFIX=-hifi Z_DUMP="$ATLAS_WORK/z/zdump.json" node tools/audit_geometry.mjs test-results/origen.json test-results/origen.md
node tools/recover.mjs test-results/origen.json
python3 tools/audit_laterality.py
```

Se compara Z con la variante economy original. Standard requiere repetir el registro espacial, revisar la correspondencia y las intersecciones antes de sustituir piezas. OpenEar y Brain for Blender aparecen en la cadena de licencias de Svitylo. No se introdujeron nuevas fuentes externas ni correcciones estéticas de posición. Pendientes la revisión profesional de contactos, la orientación global, los solapamientos y los conductos. Ninguna cavidad se cerró automáticamente.
