# Inventario de modelos, datos y licencias

| Recurso | Uso en el atlas | Licencia | Obligaciones |
|---|---|---|---|
| **BodyParts3D** 4.0 — © The Database Center for Life Science (DBCLS) | 1652 piezas detalladas (huesos, dientes, músculos, vasos, nervios, partes de órganos) con identificador FMA; base del modelo grueso | CC BY 4.0 | Atribución; indicar cambios |
| **A Bússola MED** (preparación de BodyParts3D por piezas, proyecto human-atlas) | Separación y catálogo de las 1652 piezas | CC BY 4.0 | Atribución |
| **open-anatomy-3d** 0.1.0 | Modelo base (≈129 grupos) masculino y femenino en glTF | CC BY 4.0 | Atribución |
| **Human Reference Atlas 3D Reference Organs** (HuBMAP) | Órganos femeninos del modelo base | CC BY 4.0 | Atribución |
| **MakeHuman** | Cuerpo/piel femenina del modelo base | CC0 | Ninguna |
| **Z-Anatomy** (Gauthier Kervyn), vía **Svitylo 3D Anatomy Data** 1.2.0 | 1716 piezas (músculos de la cara y masticadores, ligamentos, fascias, bolsas, nervios, vasos finos, ganglios linfáticos, núcleos del tronco, huesecillos, oído interno, senos…) y 417 nombres latinos para piezas BP3D | **CC BY-SA 4.0** | Atribución y **CompartirIgual**: las mallas derivadas (`assets/z-male.bin.gz`, `assets/z-male.mo.gz`) y `src/data/z-names.js`/`bp3d-latin.js` deben distribuirse bajo CC BY-SA 4.0 |
| Three.js r170, meshoptimizer 1.3, fflate 0.8.2, esbuild 0.28 | Motor y compilación | MIT | Conservar aviso de copyright |
| Estructuras procedurales del atlas | Embarazo, lesiones, algunas estructuras sin modelo | Propias | Se identifican como **esquemáticas** en cada ficha |
| Textos (fichas, enfermedades, preguntas) | Contenido educativo | Redacción propia; referencias citadas | No es material certificado ni validado por profesionales |

## Modificaciones realizadas a los modelos

- Simplificación con meshoptimizer (sin «sloppy» en v4: evita picos y grietas); vasos y nervios con presupuesto proporcional a su longitud.
- Z‑Anatomy: alineación con el esqueleto del atlas (campo IDW desde 201 huesos homólogos), eliminación de duplicados (≈1.700: por nombre y por superposición de superficie), suavizado Taubin de músculos/órganos/fascias, eliminación de capas dobles, desplazamiento de 2,5 mm de los músculos de la cabeza para que cubran el hueso.
- **v5 (CORPUS 3D)**: 252 piezas reempaquetadas con más resolución **de la misma malla de origen** (sin subdivisión ni geometría añadida); eliminación de 186 triángulos de fragmentos sueltos en 10 piezas; recodificación con el códec de meshoptimizer (`assets/*.mo.gz`). Las piezas de Z‑Anatomy mejoradas siguen siendo derivadas CC BY‑SA 4.0. Materiales y patrones (iris, estriación, porosidad) son **procedimentales y propios**; no se usó ningún modelo, textura ni código de aplicaciones comerciales (Complete Anatomy, Visible Body, etc.).
- Eliminación de 863 triángulos degenerados (`tools/clean_packs.py`).
- Corrección de lateralidad de 5 pares (`src/data/laterality-fixes.js`).
- **Modelo femenino del detalle**: no existen modelos femeninos de referencia pieza a pieza en estas fuentes; se obtiene **adaptando geométricamente** el detalle masculino (afín por grupo para vísceras grandes; campo suave desde los huesos para el resto; cabeza desde cráneo y mandíbula). Cada ficha lo indica. Los órganos reproductores femeninos proceden de HRA (modelo base).

## Imágenes

El atlas **no incluye** imágenes histológicas ni radiológicas: no se incorporaron recursos sin verificar su licencia (ver LIMITACIONES).

## 6.0 en desarrollo

Se recuperaron 119 piezas de BodyParts3D de abussola-med-models 1.2.0 bajo CC BY 4.0. Se compararon los catálogos y avisos de open-anatomy-3d 0.1.0 y Svitylo 1.2.0. Véanse [atribuciones completas de Svitylo](../assets/ATTRIBUTION-svitylo.md), [licencias y auditorías pendientes](../assets/LICENSES-svitylo.md) y [crédito del modelo base](../assets/ATTRIBUTION-open-anatomy-3d.md). Incluyen Brain for Blender, OpenEar, University of Dundee y HRA. Se conserva CompartirIgual 4.0 en datos derivados de Z-Anatomy. El estado de auditoría del proveedor es pendiente. El inventario de piezas derivado del catálogo se comparte bajo CC BY-SA 4.0.
