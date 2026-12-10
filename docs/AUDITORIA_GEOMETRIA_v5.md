# Auditoría de geometría (generada por `tools/audit_geometry.mjs`)

Modelo masculino detallado. «Fuente» = triángulos de la malla de origen disponible (BodyParts3D vía A Bússola MED; Z‑Anatomy vía Svitylo). «Conservado» = triángulos empaquetados / triángulos de la fuente. Bordes abiertos = aristas usadas por un solo triángulo (láminas o mallas no cerradas); orientación incoherente = aristas recorridas dos veces en el mismo sentido (normales invertidas en parte de la malla).

| Región | Piezas | Músculos (mediana conservado) | Huesos (mediana conservado) | Vasos/nervios (mediana conservado) | Piezas con < 25 % conservado | Arista media (mm) |
|---|---|---|---|---|---|---|
| cabeza | 800 | 100 % (95) | 97 % (38) | 68 % (321) | 87 | 3.0 |
| cuello | 178 | 62 % (67) | 73 % (7) | 72 % (29) | 16 | 3.1 |
| tórax | 759 | 99 % (76) | 100 % (37) | 75 % (348) | 40 | 5.5 |
| abdomen y pelvis | 427 | 100 % (47) | 100 % (13) | 80 % (194) | 19 | 5.6 |
| extremidades | 615 | 100 % (112) | 100 % (15) | 66 % (228) | 25 | 8.4 |
| manos | 287 | 98 % (20) | 100 % (54) | 74 % (85) | 4 | 4.0 |
| pies | 302 | 100 % (32) | 100 % (54) | 71 % (86) | 2 | 4.9 |

## Por tipo de tejido
| Tipo | Piezas | Triángulos fuente (mediana) | Empaquetados (mediana) | Conservado | Con bordes abiertos | Con orientación incoherente |
|---|---|---|---|---|---|---|
| muscle | 449 | 796 | 718 | 100 % | 62 | 6 |
| bone | 218 | 586 | 586 | 100 % | 15 | 0 |
| artery | 653 | 342 | 318 | 75 % | 238 | 17 |
| vein | 350 | 434 | 336 | 69 % | 136 | 7 |
| nerve | 288 | 72 | 48 | 67 % | 235 | 4 |
| organ | 347 | 650 | 644 | 100 % | 120 | 3 |
| ligament | 404 | 52 | 40 | 83 % | 291 | 6 |
| fascia | 74 | 197 | 197 | 100 % | 71 | 8 |

## Músculos de cabeza, cuello, manos y pies más simplificados
| Clave | Región | Fuente | Empaquetado | Conservado |
|---|---|---|---|---|
| fma46672 | cuello | 9108 | 720 | 8 % |
| fma46671 | cuello | 9108 | 720 | 8 % |
| fma46667 | cabeza | 5664 | 720 | 13 % |
| fma46589 | cuello | 4840 | 720 | 15 % |
| fma46590 | cuello | 4564 | 720 | 16 % |
| fma46631 | cabeza | 3418 | 720 | 21 % |
| fma46632 | cabeza | 3378 | 720 | 21 % |
| fma46732 | cabeza | 3050 | 720 | 24 % |
| fma46731 | cabeza | 3050 | 720 | 24 % |
| fma46582 | cuello | 2914 | 720 | 25 % |
| fma46728 | cabeza | 2708 | 720 | 27 % |
| fma46729 | cabeza | 2708 | 720 | 27 % |
| fma46605 | cuello | 2602 | 697 | 27 % |
| fma46702 | cabeza | 2542 | 720 | 28 % |
| fma46633 | cabeza | 2536 | 720 | 28 % |

Total: 3368 piezas · 1.630.712 triángulos empaquetados de 2.652.518 en las fuentes.
