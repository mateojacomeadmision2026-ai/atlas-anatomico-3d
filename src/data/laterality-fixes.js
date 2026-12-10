// Correcciones de lateralidad verificadas con tools/audit_laterality.py (lado izquierdo del paciente = +x).
// Cada par se intercambia porque el 100 % de los vértices de la malla estaba en el lado opuesto al nombre de la fuente.
// Se aplican en tiempo de carga (src/main.js) y también las usa la auditoría, de modo que queda registro de cada cambio.
export const SWAPS = [
  ['fma37389', 'fma37388', 'Músculo flexor corto del pulgar (BodyParts3D): izquierdo ↔ derecho'],
  ['fma73462', 'fma73461', 'Brazo del colículo superior (BodyParts3D): izquierdo ↔ derecho'],
  ['fma46634', 'fma46633', 'Músculo constrictor medio de la faringe (BodyParts3D): izquierdo ↔ derecho'],
  ['fma4950', 'fma4843', 'Vena lumbar ascendente (BodyParts3D): izquierda ↔ derecha'],
  ['z_lateral_temporomandibular_ligament_l', 'z_lateral_temporomandibular_ligament_r', 'Ligamento temporomandibular lateral (Z-Anatomy): izquierdo ↔ derecho'],
];
// Piezas con lateralidad dudosa que no se corrigen automáticamente: se muestran con aviso en su ficha.
export const REVIEW = {
  z_vagus_nerve_x_r: 'El 72 % de la malla del «nervio vago derecho» de la fuente queda a la izquierda de la línea media; probablemente incluye el tronco vagal o ramos abdominales. Lateralidad pendiente de revisión.',
};
