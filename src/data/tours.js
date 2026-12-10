// Recorridos guiados (modo Aprender) e hitos del desarrollo fetal.
export const SYS_INTRO = {
  teg: 'La piel y sus anexos forman la primera barrera del organismo. Fíjate en cómo cubre todas las capas y en las regiones donde se ajusta a relieves óseos.',
  esq: 'El esqueleto axial (cráneo, columna, costillas y esternón) protege el sistema nervioso y las vísceras torácicas; el apendicular sostiene y mueve los miembros. Identifica las referencias óseas palpables: son tus mapas en la exploración y en quirófano.',
  art: 'Las articulaciones sinoviales combinan cápsula, ligamentos y sinovial. La estabilidad depende de la congruencia ósea, los ligamentos y el control muscular.',
  mus: 'Recorre los músculos por regiones y compartimentos. Piensa siempre en origen, inserción, acción e inervación: así deducirás qué falla cuando se lesiona un nervio.',
  snc: 'Encéfalo y médula espinal: localiza cada estructura y relaciónala con su irrigación (polígono de Willis, sistema vertebrobasilar, arteria espinal anterior).',
  snp: 'Nervios craneales, plexos y nervios periféricos. Sigue sus trayectos junto a huesos y arterias: allí es donde se lesionan.',
  sna: 'El sistema autónomo regula las vísceras: simpático toracolumbar (cadenas paravertebrales, plexos prevertebrales) y parasimpático craneosacro (vago, nervios esplácnicos pélvicos).',
  sen: 'Órganos de los sentidos: vista, oído y equilibrio, olfato, gusto (lengua) y tacto (piel).',
  cv: 'Sigue la sangre: corazón → aorta y sus ramas → capilares → venas → cavas → corazón derecho → circulación pulmonar.',
  lin: 'Órganos linfoides primarios (médula ósea, timo) y secundarios (ganglios, bazo, amígdalas, tejido asociado a mucosas), unidos por los vasos linfáticos que drenan al conducto torácico.',
  resp: 'Vía aérea superior (nariz, faringe, laringe) e inferior (tráquea, bronquios, pulmones). Observa las relaciones del hilio y las cisuras.',
  dig: 'Tubo digestivo de la boca al ano y glándulas anexas (salivales, hígado con vías biliares y páncreas). Ten presente la irrigación por tronco celíaco y mesentéricas.',
  uri: 'Riñones retroperitoneales, uréteres, vejiga y uretra. Fíjate en las estrecheces ureterales, donde se impactan los cálculos.',
  endo: 'Glándulas endocrinas: hipotálamo e hipófisis (el eje de control), pineal, tiroides, paratiroides, suprarrenales, páncreas endocrino, gónadas y timo.',
  rep: 'Aparato reproductor. Cambia de modelo (hombre / mujer) para comparar las diferencias anatómicas reales: pelvis, mamas y órganos genitales.',
  emb: 'Embarazo y desarrollo fetal: mueve el control de semanas para ver crecer el útero, la placenta, el cordón y el feto, y cómo cambian las relaciones abdominales.',
};
export const REGIONS = [
  { id: 'cabeza', name: 'Cabeza y cuello', match: ['Cabeza', 'Cuello', 'Cabeza / cuello', 'Cuello / tórax', 'Cuello / axila'] },
  { id: 'torax', name: 'Tórax', match: ['Tórax', 'Tórax / abdomen', 'Cuello / tórax / abdomen'] },
  { id: 'abdomen', name: 'Abdomen y retroperitoneo', match: ['Abdomen', 'Retroperitoneo', 'Abdomen / pelvis'] },
  { id: 'pelvis', name: 'Pelvis y periné', match: ['Pelvis', 'Ingle'] },
  { id: 'msup', name: 'Miembro superior', match: ['Miembro superior', 'Axila'] },
  { id: 'minf', name: 'Miembro inferior', match: ['Miembro inferior'] },
  { id: 'dorso', name: 'Dorso y columna', match: ['Espalda', 'Columna'] },
];
export const FETAL = [
  [4, 'Semana 4–5: tubo neural cerrándose; el corazón primitivo empieza a latir (≈ día 22). Embrión de 4–5 mm.'],
  [8, 'Semana 6–8: periodo embrionario de organogénesis (máxima sensibilidad a teratógenos). Latido visible por ecografía, esbozos de extremidades y dedos. Longitud craneocaudal ≈ 1,6 cm.'],
  [12, 'Semana 9–12: comienza el periodo fetal. Genitales externos diferenciados, el feto se mueve, riñones producen orina. El fondo uterino asoma sobre la sínfisis del pubis. LCC ≈ 6 cm. Cribado del primer trimestre (translucencia nucal).'],
  [16, 'Semana 13–16: crecimiento rápido, esqueleto osificándose, movimientos coordinados. El útero sale de la pelvis.'],
  [20, 'Semana 17–20: la madre percibe movimientos fetales; lanugo y vérnix. Ecografía morfológica (semana 20). Fondo uterino a la altura del ombligo. ≈ 25 cm y 300 g.'],
  [24, 'Semana 21–24: límite de viabilidad (22–24 sem). Comienzan a formarse los neumocitos tipo II (surfactante). ≈ 600 g.'],
  [28, 'Semana 25–28: ojos abiertos, ciclos de sueño-vigilia. Cribado de diabetes gestacional (24–28 sem). ≈ 1 kg.'],
  [32, 'Semana 29–32: acumulación de grasa, la mayoría se coloca en presentación cefálica. ≈ 1,7 kg.'],
  [36, 'Semana 33–36: maduración pulmonar (surfactante suficiente hacia la 34). Fondo uterino junto al apéndice xifoides. ≈ 2,6 kg.'],
  [40, 'Semana 37–40: a término. Encajamiento de la cabeza en la pelvis (el fondo uterino desciende). ≈ 50 cm y 3,3 kg.'],
];
export function fetalNote(w) { for (const [lim, t] of FETAL) if (w <= lim) return t; return FETAL[FETAL.length - 1][1]; }
