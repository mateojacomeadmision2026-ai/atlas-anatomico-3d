// Registro de estructuras: nombre (es / latín / inglés), sistema y color.
// Para pares bilaterales se define una base y se generan _l (izquierdo) y _r (derecho).
// Género gramatical: g = 'm' | 'f' (español) ; lg = 'm' | 'f' | 'n' (latín) ; pl = plural.

export const SYSTEMS = [
  { id: 'teg', name: 'Tegumentario', group: 'Cubierta', col: '#d9a27f' },
  { id: 'mus', name: 'Muscular', group: 'Locomotor', col: '#b5524a' },
  { id: 'esq', name: 'Esquelético', group: 'Locomotor', col: '#e3d6b8' },
  { id: 'art', name: 'Articular y ligamentos', group: 'Locomotor', col: '#8fc1b5' },
  { id: 'snc', name: 'Nervioso central', group: 'Nervioso', col: '#f0bcb0' },
  { id: 'snp', name: 'Nervioso periférico', group: 'Nervioso', col: '#f2c94c' },
  { id: 'sna', name: 'Nervioso autónomo', group: 'Nervioso', col: '#e7a83c' },
  { id: 'sen', name: 'Órganos de los sentidos', group: 'Nervioso', col: '#7fb3d5' },
  { id: 'cv', name: 'Cardiovascular', group: 'Vísceras', col: '#c8323c' },
  { id: 'lin', name: 'Linfático e inmunitario', group: 'Vísceras', col: '#6fbf73' },
  { id: 'resp', name: 'Respiratorio', group: 'Vísceras', col: '#e89aa2' },
  { id: 'dig', name: 'Digestivo', group: 'Vísceras', col: '#e0a07c' },
  { id: 'uri', name: 'Urinario', group: 'Vísceras', col: '#c9a227' },
  { id: 'endo', name: 'Endocrino', group: 'Vísceras', col: '#b77fd1' },
  { id: 'rep', name: 'Reproductor', group: 'Vísceras', col: '#d98a9a' },
  { id: 'emb', name: 'Embarazo y desarrollo fetal', group: 'Vísceras', col: '#e7b7c8', female: true },
];
export const SYS = Object.fromEntries(SYSTEMS.map(s => [s.id, s]));
export const LAYER_OF = { teg: 0, mus: 1, esq: 2, art: 2 };

// [clave, es, latín, inglés, sistema, color, opciones]
// opciones: g (género es), lg (género latín), pl, also (otros sistemas), op (opacidad base), sex, reg (región)
const C = {
  bone: '#e8dcc0', bone2: '#ddd0b0', tooth: '#f4efe2', cart: '#b9d6d0', mus: '#b4524b', mus2: '#a8463f', ten: '#cbb59b', lig: '#9fcabf',
  nerve: '#f2c94c', cns: '#efc2b6', art: '#c8323c', vein: '#3c63b8', pulm: '#8b4fa8', lymph: '#6fbf73', lung: '#e9a3a8', heart: '#b8423c',
  liver: '#8a3b2e', gi: '#e3a58a', gb: '#5c8a3a', panc: '#e8c27a', spleen: '#7a2e4a', kid: '#9b3d33', blad: '#e0b48f', gland: '#c8873a', endo: '#b77fd1',
  repro: '#d98a9a', skin: '#e2b18d', eye: '#eef1f4', sense: '#7fb3d5', hair: '#3b2a20',
};

const RAW = [
  // ---- TEGUMENTARIO ----
  ['skin', 'Piel', 'Cutis', 'Skin', 'teg', C.skin, { g: 'f', lg: 'f', also: ['sen'], reg: 'Todo el cuerpo' }],
  ['p_hair', 'Pelo del cuero cabelludo', 'Capilli', 'Scalp hair', 'teg', C.hair, { g: 'm', reg: 'Cabeza' }],
  // ---- ESQUELÉTICO ----
  ['skull', 'Cráneo', 'Cranium', 'Skull', 'esq', C.bone, { reg: 'Cabeza' }],
  ['mandible', 'Mandíbula', 'Mandibula', 'Mandible', 'esq', C.bone, { g: 'f', reg: 'Cabeza' }],
  ['teeth', 'Dientes', 'Dentes', 'Teeth', 'esq', C.tooth, { pl: 1, also: ['dig'], reg: 'Cabeza' }],
  ['spine_cervical', 'Columna cervical (C1–C7)', 'Vertebrae cervicales', 'Cervical spine', 'esq', C.bone, { g: 'f', reg: 'Cuello' }],
  ['spine_thoracic', 'Columna torácica (T1–T12)', 'Vertebrae thoracicae', 'Thoracic spine', 'esq', C.bone, { g: 'f', reg: 'Tórax' }],
  ['spine_lumbar', 'Columna lumbar (L1–L5)', 'Vertebrae lumbales', 'Lumbar spine', 'esq', C.bone, { g: 'f', reg: 'Abdomen' }],
  ['sternum', 'Esternón', 'Sternum', 'Sternum', 'esq', C.bone, { reg: 'Tórax' }],
  ['ribs', 'Costillas', 'Costae', 'Ribs', 'esq', C.bone, { pair: 1, g: 'f', pl: 1, lg: 'f', reg: 'Tórax' }],
  ['costal_cartilages', 'Cartílagos costales', 'Cartilagines costales', 'Costal cartilages', 'esq', C.cart, { pl: 1, reg: 'Tórax' }],
  ['clavicle', 'Clavícula', 'Clavicula', 'Clavicle', 'esq', C.bone, { pair: 1, g: 'f', lg: 'f', reg: 'Miembro superior' }],
  ['scapula', 'Escápula', 'Scapula', 'Scapula', 'esq', C.bone, { pair: 1, g: 'f', lg: 'f', reg: 'Miembro superior' }],
  ['humerus', 'Húmero', 'Humerus', 'Humerus', 'esq', C.bone, { pair: 1, reg: 'Miembro superior' }],
  ['forearm', 'Huesos del antebrazo (radio y cúbito)', 'Ossa antebrachii', 'Forearm bones (radius and ulna)', 'esq', C.bone, { pair: 1, pl: 1, lg: 'n', reg: 'Miembro superior' }],
  ['hand', 'Huesos de la mano', 'Ossa manus', 'Hand bones', 'esq', C.bone, { pair: 1, pl: 1, lg: 'n', reg: 'Miembro superior' }],
  ['pelvis', 'Pelvis ósea (coxales y sacro)', 'Pelvis', 'Bony pelvis', 'esq', C.bone, { g: 'f', reg: 'Pelvis' }],
  ['femur', 'Fémur', 'Femur', 'Femur', 'esq', C.bone, { pair: 1, lg: 'n', reg: 'Miembro inferior' }],
  ['patella', 'Rótula', 'Patella', 'Patella', 'esq', C.bone, { pair: 1, g: 'f', lg: 'f', reg: 'Miembro inferior' }],
  ['lower_leg', 'Huesos de la pierna (tibia y peroné)', 'Ossa cruris', 'Leg bones (tibia and fibula)', 'esq', C.bone, { pair: 1, pl: 1, lg: 'n', reg: 'Miembro inferior' }],
  ['foot', 'Huesos del pie', 'Ossa pedis', 'Foot bones', 'esq', C.bone, { pair: 1, pl: 1, lg: 'n', reg: 'Miembro inferior' }],
  // ---- ARTICULAR ----
  ['shoulder', 'Articulación del hombro (glenohumeral)', 'Articulatio humeri', 'Shoulder joint', 'art', C.lig, { pair: 1, g: 'f', lg: 'f', op: 0.55, reg: 'Miembro superior' }],
  ['elbow', 'Articulación del codo', 'Articulatio cubiti', 'Elbow joint', 'art', C.lig, { pair: 1, g: 'f', lg: 'f', op: 0.55, reg: 'Miembro superior' }],
  ['wrist', 'Articulación de la muñeca (radiocarpiana)', 'Articulatio radiocarpalis', 'Wrist joint', 'art', C.lig, { pair: 1, g: 'f', lg: 'f', op: 0.55, reg: 'Miembro superior' }],
  ['hip', 'Articulación de la cadera (coxofemoral)', 'Articulatio coxae', 'Hip joint', 'art', C.lig, { pair: 1, g: 'f', lg: 'f', op: 0.55, reg: 'Miembro inferior' }],
  ['knee', 'Articulación de la rodilla', 'Articulatio genus', 'Knee joint', 'art', C.lig, { pair: 1, g: 'f', lg: 'f', op: 0.5, reg: 'Miembro inferior' }],
  ['ankle', 'Articulación del tobillo (talocrural)', 'Articulatio talocruralis', 'Ankle joint', 'art', C.lig, { pair: 1, g: 'f', lg: 'f', op: 0.55, reg: 'Miembro inferior' }],
  ['p_knee_lig', 'Ligamentos de la rodilla (cruzados, colaterales, rotuliano)', 'Ligamenta genus', 'Knee ligaments', 'art', '#e6e0c8', { pair: 1, pl: 1, lg: 'n', reg: 'Miembro inferior' }],
  ['p_inguinal_lig', 'Ligamento inguinal', 'Ligamentum inguinale', 'Inguinal ligament', 'art', '#e6e0c8', { pair: 1, lg: 'n', reg: 'Pelvis' }],
  // ---- MUSCULAR ----
  ['neck_muscles', 'Músculos del cuello (esternocleidomastoideo, escalenos, infrahioideos)', 'Musculi colli', 'Neck muscles', 'mus', C.mus, { pair: 1, pl: 1, reg: 'Cuello' }],
  ['trapezius', 'Músculo trapecio', 'Musculus trapezius', 'Trapezius', 'mus', C.mus, { pair: 1, reg: 'Espalda' }],
  ['deltoid', 'Músculo deltoides', 'Musculus deltoideus', 'Deltoid', 'mus', C.mus, { pair: 1, reg: 'Miembro superior' }],
  ['rotator_cuff', 'Manguito rotador (supraespinoso, infraespinoso, redondo menor, subescapular)', 'Musculi rotatores humeri', 'Rotator cuff', 'mus', C.mus2, { pair: 1, reg: 'Miembro superior' }],
  ['shoulder_muscles', 'Músculos de la cintura escapular (dorsal ancho, redondo mayor, serrato, romboides)', 'Musculi cinguli pectoralis', 'Shoulder girdle muscles', 'mus', C.mus, { pair: 1, pl: 1, reg: 'Espalda' }],
  ['chest_muscles', 'Músculos pectorales (mayor y menor)', 'Musculi pectorales', 'Pectoral muscles', 'mus', C.mus, { pair: 1, pl: 1, reg: 'Tórax' }],
  ['intercostals', 'Músculos intercostales', 'Musculi intercostales', 'Intercostal muscles', 'mus', C.mus2, { pair: 1, pl: 1, also: ['resp'], reg: 'Tórax' }],
  ['diaphragm', 'Diafragma', 'Diaphragma', 'Diaphragm', 'mus', '#c0625a', { lg: 'n', also: ['resp'], reg: 'Tórax / abdomen' }],
  ['abdominal_muscles', 'Músculos de la pared abdominal (recto, oblicuos, transverso)', 'Musculi abdominis', 'Abdominal wall muscles', 'mus', C.mus, { pl: 1, reg: 'Abdomen' }],
  ['back_muscles', 'Músculos profundos del dorso (erectores de la columna)', 'Musculi dorsi proprii', 'Deep back muscles', 'mus', C.mus2, { pair: 1, pl: 1, reg: 'Espalda' }],
  ['upper_arm_muscles', 'Músculos del brazo (bíceps, braquial, tríceps)', 'Musculi brachii', 'Upper arm muscles', 'mus', C.mus, { pair: 1, pl: 1, reg: 'Miembro superior' }],
  ['forearm_muscles', 'Músculos del antebrazo (flexores y extensores)', 'Musculi antebrachii', 'Forearm muscles', 'mus', C.mus, { pair: 1, pl: 1, reg: 'Miembro superior' }],
  ['hand_muscles', 'Músculos de la mano (tenares, hipotenares, interóseos, lumbricales)', 'Musculi manus', 'Hand muscles', 'mus', C.mus2, { pair: 1, pl: 1, reg: 'Miembro superior' }],
  ['iliopsoas', 'Músculo iliopsoas', 'Musculus iliopsoas', 'Iliopsoas', 'mus', C.mus2, { pair: 1, reg: 'Abdomen / pelvis' }],
  ['gluteal', 'Músculos glúteos (mayor, medio, menor)', 'Musculi glutei', 'Gluteal muscles', 'mus', C.mus, { pair: 1, pl: 1, reg: 'Miembro inferior' }],
  ['pelvic_floor', 'Suelo pélvico (elevador del ano, coccígeo, periné)', 'Diaphragma pelvis', 'Pelvic floor', 'mus', C.mus2, { reg: 'Pelvis' }],
  ['quadriceps', 'Músculo cuádriceps femoral', 'Musculus quadriceps femoris', 'Quadriceps femoris', 'mus', C.mus, { pair: 1, reg: 'Miembro inferior' }],
  ['adductors', 'Músculos aductores del muslo', 'Musculi adductores', 'Thigh adductors', 'mus', C.mus2, { pair: 1, pl: 1, reg: 'Miembro inferior' }],
  ['hamstrings', 'Músculos isquiotibiales', 'Musculi ischiocrurales', 'Hamstrings', 'mus', C.mus, { pair: 1, pl: 1, reg: 'Miembro inferior' }],
  ['calf', 'Músculos de la pantorrilla (tríceps sural)', 'Musculus triceps surae', 'Calf muscles', 'mus', C.mus, { pair: 1, pl: 1, reg: 'Miembro inferior' }],
  ['shin_muscles', 'Músculos anteriores y laterales de la pierna', 'Musculi cruris anteriores et laterales', 'Anterior and lateral leg muscles', 'mus', C.mus2, { pair: 1, pl: 1, reg: 'Miembro inferior' }],
  ['foot_muscles', 'Músculos del pie', 'Musculi pedis', 'Foot muscles', 'mus', C.mus2, { pair: 1, pl: 1, reg: 'Miembro inferior' }],
  // ---- NERVIOSO CENTRAL ----
  ['brain', 'Cerebro', 'Cerebrum', 'Cerebrum', 'snc', C.cns, { lg: 'n', reg: 'Cabeza' }],
  ['cerebellum', 'Cerebelo', 'Cerebellum', 'Cerebellum', 'snc', '#e2a99c', { lg: 'n', reg: 'Cabeza' }],
  ['brainstem', 'Tronco del encéfalo', 'Truncus encephali', 'Brainstem', 'snc', '#d79a8c', { reg: 'Cabeza' }],
  ['spinal_cord', 'Médula espinal y cola de caballo', 'Medulla spinalis', 'Spinal cord', 'snc', '#f3d27a', { g: 'f', lg: 'f', reg: 'Columna' }],
  // ---- PERIFÉRICO ----
  ['cranial_nerves', 'Nervios craneales', 'Nervi craniales', 'Cranial nerves', 'snp', C.nerve, { pl: 1, reg: 'Cabeza' }],
  ['p_brachial_plexus', 'Plexo braquial', 'Plexus brachialis', 'Brachial plexus', 'snp', C.nerve, { pair: 1, reg: 'Cuello / axila' }],
  ['p_median', 'Nervio mediano', 'Nervus medianus', 'Median nerve', 'snp', C.nerve, { pair: 1, reg: 'Miembro superior' }],
  ['p_ulnar', 'Nervio cubital (ulnar)', 'Nervus ulnaris', 'Ulnar nerve', 'snp', C.nerve, { pair: 1, reg: 'Miembro superior' }],
  ['p_radial', 'Nervio radial', 'Nervus radialis', 'Radial nerve', 'snp', C.nerve, { pair: 1, reg: 'Miembro superior' }],
  ['p_intercostal', 'Nervios intercostales', 'Nervi intercostales', 'Intercostal nerves', 'snp', C.nerve, { pl: 1, reg: 'Tórax' }],
  ['p_phrenic', 'Nervios frénicos', 'Nervi phrenici', 'Phrenic nerves', 'snp', C.nerve, { pl: 1, reg: 'Cuello / tórax' }],
  ['p_femoral', 'Nervio femoral y safeno', 'Nervus femoralis', 'Femoral nerve', 'snp', C.nerve, { pair: 1, reg: 'Miembro inferior' }],
  ['p_sciatic', 'Nervio ciático', 'Nervus ischiadicus', 'Sciatic nerve', 'snp', C.nerve, { pair: 1, reg: 'Miembro inferior' }],
  ['p_tibial', 'Nervio tibial', 'Nervus tibialis', 'Tibial nerve', 'snp', C.nerve, { pair: 1, reg: 'Miembro inferior' }],
  ['p_fibular', 'Nervio peroneo (fibular) común', 'Nervus fibularis communis', 'Common fibular nerve', 'snp', C.nerve, { pair: 1, reg: 'Miembro inferior' }],
  // ---- AUTÓNOMO ----
  ['p_vagus', 'Nervios vagos (X par)', 'Nervi vagi', 'Vagus nerves', 'sna', '#e7a83c', { pl: 1, also: ['snp'], reg: 'Cuello / tórax / abdomen' }],
  ['p_sympathetic', 'Troncos simpáticos y ganglios paravertebrales', 'Trunci sympathici', 'Sympathetic trunks', 'sna', '#e7a83c', { pl: 1, reg: 'Columna' }],
  ['p_celiac', 'Plexo y ganglios celíacos', 'Plexus coeliacus', 'Celiac plexus', 'sna', '#e7a83c', { reg: 'Abdomen' }],
  // ---- SENTIDOS ----
  ['eye', 'Ojo (globo ocular y anexos)', 'Oculus', 'Eye', 'sen', C.eye, { pair: 1, reg: 'Cabeza' }],
  ['p_inner_ear', 'Oído interno (cóclea y laberinto)', 'Auris interna', 'Inner ear', 'sen', '#e6d2f0', { pair: 1, lg: 'f', reg: 'Cabeza' }],
  ['p_middle_ear', 'Oído medio (caja timpánica y huesecillos)', 'Auris media', 'Middle ear', 'sen', '#f0e3c0', { pair: 1, lg: 'f', reg: 'Cabeza' }],
  ['p_olfactory', 'Bulbos y cintillas olfatorias (I par)', 'Bulbus olfactorius', 'Olfactory bulbs', 'sen', C.nerve, { pl: 1, also: ['snc'], reg: 'Cabeza' }],
  ['p_nasal_cavity', 'Cavidad nasal y mucosa olfatoria', 'Cavitas nasi', 'Nasal cavity', 'resp', '#e7b0a8', { g: 'f', lg: 'f', op: 0.45, also: ['sen'], reg: 'Cabeza' }],
  ['tongue', 'Lengua', 'Lingua', 'Tongue', 'dig', '#c96a6a', { g: 'f', lg: 'f', also: ['sen'], reg: 'Cabeza' }],
  // ---- CARDIOVASCULAR ----
  ['heart', 'Corazón', 'Cor', 'Heart', 'cv', C.heart, { lg: 'n', reg: 'Tórax' }],
  ['coronary_arteries', 'Arterias coronarias', 'Arteriae coronariae', 'Coronary arteries', 'cv', '#e0484f', { g: 'f', pl: 1, reg: 'Tórax' }],
  ['aorta', 'Aorta', 'Aorta', 'Aorta', 'cv', C.art, { g: 'f', lg: 'f', reg: 'Tórax / abdomen' }],
  ['carotid', 'Arteria carótida común', 'Arteria carotis communis', 'Common carotid artery', 'cv', C.art, { pair: 1, g: 'f', lg: 'f', reg: 'Cuello' }],
  ['arteries_head', 'Arterias de la cabeza y del encéfalo', 'Arteriae capitis', 'Head arteries', 'cv', C.art, { g: 'f', pl: 1, reg: 'Cabeza' }],
  ['arteries_thorax', 'Arterias del tórax (subclavias, torácicas internas, intercostales)', 'Arteriae thoracis', 'Thoracic arteries', 'cv', C.art, { g: 'f', pl: 1, reg: 'Tórax' }],
  ['arteries_abdomen', 'Arterias abdominales (tronco celíaco, mesentéricas, renales)', 'Arteriae abdominis', 'Abdominal arteries', 'cv', C.art, { g: 'f', pl: 1, reg: 'Abdomen' }],
  ['arteries_pelvis', 'Arterias ilíacas y pélvicas', 'Arteriae iliacae', 'Iliac and pelvic arteries', 'cv', C.art, { g: 'f', pl: 1, reg: 'Pelvis' }],
  ['arteries_arm', 'Arterias del miembro superior', 'Arteriae membri superioris', 'Upper limb arteries', 'cv', C.art, { pair: 1, g: 'f', pl: 1, reg: 'Miembro superior' }],
  ['arteries_leg', 'Arterias del miembro inferior', 'Arteriae membri inferioris', 'Lower limb arteries', 'cv', C.art, { pair: 1, g: 'f', pl: 1, reg: 'Miembro inferior' }],
  ['pulmonary_vessels', 'Tronco y vasos pulmonares', 'Vasa pulmonalia', 'Pulmonary vessels', 'cv', C.pulm, { pl: 1, also: ['resp'], reg: 'Tórax' }],
  ['vena_cava_superior', 'Vena cava superior', 'Vena cava superior', 'Superior vena cava', 'cv', C.vein, { g: 'f', lg: 'f', reg: 'Tórax' }],
  ['vena_cava_inferior', 'Vena cava inferior', 'Vena cava inferior', 'Inferior vena cava', 'cv', C.vein, { g: 'f', lg: 'f', reg: 'Abdomen' }],
  ['veins_thorax', 'Venas del tórax y del cuello (yugulares, braquiocefálicas, ácigos)', 'Venae thoracis', 'Thoracic and neck veins', 'cv', C.vein, { g: 'f', pl: 1, reg: 'Tórax' }],
  ['veins_abdomen', 'Venas abdominales (porta, esplénica, mesentéricas, renales)', 'Venae abdominis', 'Abdominal veins', 'cv', C.vein, { g: 'f', pl: 1, reg: 'Abdomen' }],
  ['veins_pelvis', 'Venas ilíacas y pélvicas', 'Venae iliacae', 'Iliac and pelvic veins', 'cv', C.vein, { g: 'f', pl: 1, reg: 'Pelvis' }],
  ['veins_arm', 'Venas del miembro superior', 'Venae membri superioris', 'Upper limb veins', 'cv', C.vein, { pair: 1, g: 'f', pl: 1, reg: 'Miembro superior' }],
  ['veins_leg', 'Venas del miembro inferior', 'Venae membri inferioris', 'Lower limb veins', 'cv', C.vein, { pair: 1, g: 'f', pl: 1, reg: 'Miembro inferior' }],
  // ---- LINFÁTICO ----
  ['spleen', 'Bazo', 'Lien (splen)', 'Spleen', 'lin', C.spleen, { reg: 'Abdomen' }],
  ['thymus', 'Timo', 'Thymus', 'Thymus', 'lin', '#d9b38c', { also: ['endo'], reg: 'Tórax' }],
  ['p_thoracic_duct', 'Conducto torácico y cisterna del quilo', 'Ductus thoracicus', 'Thoracic duct', 'lin', '#9bd39e', { reg: 'Tórax / abdomen' }],
  ['p_ln_cervical', 'Ganglios linfáticos cervicales', 'Nodi lymphoidei cervicales', 'Cervical lymph nodes', 'lin', C.lymph, { pair: 1, pl: 1, reg: 'Cuello' }],
  ['p_ln_axillary', 'Ganglios linfáticos axilares', 'Nodi lymphoidei axillares', 'Axillary lymph nodes', 'lin', C.lymph, { pair: 1, pl: 1, reg: 'Axila' }],
  ['p_ln_mediastinal', 'Ganglios mediastínicos e hiliares', 'Nodi lymphoidei mediastinales', 'Mediastinal lymph nodes', 'lin', C.lymph, { pl: 1, reg: 'Tórax' }],
  ['p_ln_abdominal', 'Ganglios paraaórticos e ilíacos', 'Nodi lymphoidei lumbales et iliaci', 'Para-aortic and iliac nodes', 'lin', C.lymph, { pl: 1, reg: 'Abdomen / pelvis' }],
  ['p_ln_mesenteric', 'Ganglios mesentéricos', 'Nodi lymphoidei mesenterici', 'Mesenteric lymph nodes', 'lin', C.lymph, { pl: 1, reg: 'Abdomen' }],
  ['p_ln_inguinal', 'Ganglios linfáticos inguinales', 'Nodi lymphoidei inguinales', 'Inguinal lymph nodes', 'lin', C.lymph, { pair: 1, pl: 1, reg: 'Ingle' }],
  ['p_tonsils', 'Amígdalas (palatinas y faríngea)', 'Tonsillae', 'Tonsils', 'lin', '#e07f7f', { g: 'f', pl: 1, reg: 'Cabeza / cuello' }],
  // ---- RESPIRATORIO ----
  ['larynx', 'Laringe', 'Larynx', 'Larynx', 'resp', '#b9cfd6', { g: 'f', lg: 'm', reg: 'Cuello' }],
  ['trachea', 'Tráquea', 'Trachea', 'Trachea', 'resp', '#c9dde2', { g: 'f', lg: 'f', reg: 'Cuello / tórax' }],
  ['bronchi', 'Bronquios principales', 'Bronchi principales', 'Main bronchi', 'resp', '#cfe0e4', { pl: 1, reg: 'Tórax' }],
  ['lung', 'Pulmón', 'Pulmo', 'Lung', 'resp', C.lung, { pair: 1, reg: 'Tórax' }],
  // ---- DIGESTIVO ----
  ['salivary_glands', 'Glándulas salivales (parótida, submandibular, sublingual)', 'Glandulae salivariae', 'Salivary glands', 'dig', C.gland, { g: 'f', pl: 1, reg: 'Cabeza' }],
  ['pharynx', 'Faringe', 'Pharynx', 'Pharynx', 'dig', '#d48a80', { g: 'f', lg: 'm', also: ['resp'], reg: 'Cuello' }],
  ['esophagus', 'Esófago', 'Oesophagus', 'Esophagus', 'dig', '#d48a80', { reg: 'Cuello / tórax' }],
  ['stomach', 'Estómago', 'Gaster (ventriculus)', 'Stomach', 'dig', C.gi, { reg: 'Abdomen' }],
  ['small_intestine', 'Intestino delgado (duodeno, yeyuno, íleon)', 'Intestinum tenue', 'Small intestine', 'dig', '#e8b49a', { lg: 'n', reg: 'Abdomen' }],
  ['colon', 'Intestino grueso (ciego, colon, recto)', 'Intestinum crassum', 'Large intestine', 'dig', '#d9967a', { lg: 'n', reg: 'Abdomen' }],
  ['appendix', 'Apéndice vermiforme', 'Appendix vermiformis', 'Vermiform appendix', 'dig', '#c86f5a', { lg: 'f', reg: 'Abdomen' }],
  ['liver', 'Hígado', 'Hepar', 'Liver', 'dig', C.liver, { lg: 'n', reg: 'Abdomen' }],
  ['gallbladder', 'Vesícula biliar', 'Vesica biliaris', 'Gallbladder', 'dig', C.gb, { g: 'f', lg: 'f', reg: 'Abdomen' }],
  ['p_bile_ducts', 'Vías biliares (hepáticos, cístico, colédoco)', 'Ductus biliferi', 'Bile ducts', 'dig', '#7aa64a', { g: 'f', pl: 1, reg: 'Abdomen' }],
  ['pancreas', 'Páncreas', 'Pancreas', 'Pancreas', 'dig', C.panc, { lg: 'n', also: ['endo'], reg: 'Abdomen' }],
  ['p_pancreatic_duct', 'Conducto pancreático (de Wirsung)', 'Ductus pancreaticus', 'Pancreatic duct', 'dig', '#d6a23e', { reg: 'Abdomen' }],
  // ---- URINARIO ----
  ['kidney', 'Riñón', 'Ren', 'Kidney', 'uri', C.kid, { pair: 1, reg: 'Retroperitoneo' }],
  ['ureter', 'Uréter', 'Ureter', 'Ureter', 'uri', '#d9b25a', { pair: 1, reg: 'Retroperitoneo' }],
  ['bladder', 'Vejiga urinaria', 'Vesica urinaria', 'Urinary bladder', 'uri', C.blad, { g: 'f', lg: 'f', reg: 'Pelvis' }],
  ['p_urethra', 'Uretra', 'Urethra', 'Urethra', 'uri', '#d9b25a', { g: 'f', lg: 'f', also: ['rep'], reg: 'Pelvis' }],
  // ---- ENDOCRINO ----
  ['p_hypothalamus', 'Hipotálamo', 'Hypothalamus', 'Hypothalamus', 'endo', C.endo, { also: ['snc'], reg: 'Cabeza' }],
  ['pituitary', 'Hipófisis', 'Hypophysis (glandula pituitaria)', 'Pituitary gland', 'endo', C.endo, { g: 'f', lg: 'f', reg: 'Cabeza' }],
  ['p_pineal', 'Glándula pineal (epífisis)', 'Glandula pinealis', 'Pineal gland', 'endo', C.endo, { g: 'f', lg: 'f', reg: 'Cabeza' }],
  ['p_thyroid', 'Glándula tiroides', 'Glandula thyroidea', 'Thyroid gland', 'endo', '#a8556b', { g: 'f', lg: 'f', reg: 'Cuello' }],
  ['p_parathyroid', 'Glándulas paratiroides', 'Glandulae parathyroideae', 'Parathyroid glands', 'endo', '#e2b04a', { g: 'f', pl: 1, reg: 'Cuello' }],
  ['adrenal', 'Glándula suprarrenal', 'Glandula suprarenalis', 'Adrenal gland', 'endo', '#d9a13f', { pair: 1, g: 'f', lg: 'f', reg: 'Retroperitoneo' }],
  // ---- REPRODUCTOR ----
  ['reproductive', 'Genitales masculinos (pene, testículos, conductos deferentes, vesículas seminales)', 'Organa genitalia masculina', 'Male genital organs', 'rep', C.repro, { pl: 1, also: ['endo'], sex: 'male', reg: 'Pelvis' }],
  ['prostate', 'Próstata', 'Prostata', 'Prostate', 'rep', '#c98a6a', { g: 'f', lg: 'f', sex: 'male', reg: 'Pelvis' }],
  ['breast', 'Mama', 'Mamma', 'Breast', 'rep', '#e7b8a0', { pair: 1, g: 'f', lg: 'f', also: ['teg'], sex: 'female', reg: 'Tórax' }],
  ['uterus', 'Útero', 'Uterus', 'Uterus', 'rep', '#cf7a8c', { sex: 'female', reg: 'Pelvis' }],
  ['ovary', 'Ovario', 'Ovarium', 'Ovary', 'rep', '#e8b4c4', { pair: 1, lg: 'n', also: ['endo'], sex: 'female', reg: 'Pelvis' }],
  ['fallopian_tubes', 'Trompas uterinas (de Falopio)', 'Tubae uterinae', 'Uterine tubes', 'rep', '#e39aae', { g: 'f', pl: 1, sex: 'female', reg: 'Pelvis' }],
  ['vagina', 'Vagina', 'Vagina', 'Vagina', 'rep', '#d98a9a', { g: 'f', lg: 'f', sex: 'female', reg: 'Pelvis' }],
  // ---- EMBARAZO ----
  ['preg_uterus', 'Útero grávido', 'Uterus gravidus', 'Gravid uterus', 'emb', '#c8707f', { op: 0.38, sex: 'female', reg: 'Abdomen / pelvis' }],
  ['preg_amnion', 'Saco amniótico y líquido amniótico', 'Amnion', 'Amniotic sac', 'emb', '#a9d4e6', { op: 0.25, sex: 'female', reg: 'Abdomen / pelvis' }],
  ['preg_placenta', 'Placenta', 'Placenta', 'Placenta', 'emb', '#8e2f43', { g: 'f', lg: 'f', sex: 'female', reg: 'Abdomen / pelvis' }],
  ['preg_fetus', 'Feto', 'Fetus', 'Fetus', 'emb', '#efb6a0', { sex: 'female', reg: 'Abdomen / pelvis' }],
  ['preg_cord', 'Cordón umbilical', 'Funiculus umbilicalis', 'Umbilical cord', 'emb', '#b9b6d9', { sex: 'female', reg: 'Abdomen / pelvis' }],
];

function sideName(es, opt, side) {
  const g = opt.g || 'm', pl = opt.pl;
  const adj = side === 'l' ? (g === 'f' ? (pl ? 'izquierdas' : 'izquierda') : (pl ? 'izquierdos' : 'izquierdo')) : (g === 'f' ? (pl ? 'derechas' : 'derecha') : (pl ? 'derechos' : 'derecho'));
  return `${es} ${adj}`;
}
function sideLatin(la, opt, side) {
  const lg = opt.lg || 'm', pl = opt.pl;
  const L = { m: ['sinister', 'sinistri'], f: ['sinistra', 'sinistrae'], n: ['sinistrum', 'sinistra'] }, R = { m: ['dexter', 'dextri'], f: ['dextra', 'dextrae'], n: ['dextrum', 'dextra'] };
  return `${la} ${(side === 'l' ? L : R)[lg][pl ? 1 : 0]}`;
}

export const STRUCT = {}; // clave -> {key, base, side, es, la, en, sys, col, also, sex, op, reg, layer}
for (const [key, es, la, en, sys, col, opt = {}] of RAW) {
  const base = { base: key, sys, col, also: opt.also || [], sex: opt.sex, op: opt.op, reg: opt.reg, layer: LAYER_OF[sys] ?? 3 };
  if (key === 'p_hair') base.layer = 0;
  if (opt.pair) {
    for (const side of ['l', 'r']) {
      STRUCT[`${key}_${side}`] = { ...base, key: `${key}_${side}`, side, es: sideName(es, opt, side), la: sideLatin(la, opt, side), en: `${side === 'l' ? 'Left' : 'Right'} ${en.charAt(0).toLowerCase()}${en.slice(1)}` };
    }
  } else STRUCT[key] = { ...base, key, es, la, en };
}
// nombres cortos para etiquetas 3D
export function shortName(s) { return s.es.replace(/\s*\(.*?\)/g, '').replace(/^Músculos? (del |de la |de los )?/, m => m).replace(/ izquierd[oa]s?$/, ' izq.').replace(/ derech[oa]s?$/, ' der.'); }
