# Traductor latín anatómico (Terminologia Anatomica) → español.
# Sustantivos en nominativo: N; genitivos (se traducen con «de» + artículo): G; adjetivos irregulares: A.
# Los adjetivos regulares se transliteran por reglas (‑alis→‑al, ‑icus→‑ico con tilde, ‑eus→‑eo, thy→ti, ph→f…).
import re, unicodedata

# ---------------------------------------------------------------- sustantivos (nominativo)
# latín: (español, género, plural)
N = {
 'musculus': ('músculo', 'm', 0), 'musculi': ('músculos', 'm', 1), 'muculi': ('músculos', 'm', 1), 'arteria': ('arteria', 'f', 0), 'arteriae': ('arterias', 'f', 1), 'vena': ('vena', 'f', 0), 'venae': ('venas', 'f', 1),
 'nervus': ('nervio', 'm', 0), 'nervi': ('nervios', 'm', 1), 'ramus': ('ramo', 'm', 0), 'rami': ('ramos', 'm', 1), 'nodus': ('ganglio linfático', 'm', 0), 'nodi': ('ganglios linfáticos', 'm', 1),
 'ligamentum': ('ligamento', 'm', 0), 'ligamenta': ('ligamentos', 'm', 1), 'os': ('hueso', 'm', 0), 'ossa': ('huesos', 'm', 1), 'ossicula': ('huesecillos', 'm', 1), 'pars': ('parte', 'f', 0), 'partes': ('partes', 'f', 1),
 'caput': ('cabeza', 'f', 0), 'capita': ('cabezas', 'f', 1), 'venter': ('vientre', 'm', 0), 'fascia': ('fascia', 'f', 0), 'fasciae': ('fascias', 'f', 1), 'bursa': ('bolsa', 'f', 0), 'bursae': ('bolsas', 'f', 1),
 'vagina': ('vaina', 'f', 0), 'vaginae': ('vainas', 'f', 1), 'tendo': ('tendón', 'm', 0), 'tendon': ('tendón', 'm', 0), 'tendines': ('tendones', 'm', 1), 'articulatio': ('articulación', 'f', 0), 'articulationes': ('articulaciones', 'f', 1), 'articultiones': ('articulaciones', 'f', 1),
 'articulation': ('articulación', 'f', 0), 'capsula': ('cápsula', 'f', 0), 'capsulae': ('cápsulas', 'f', 1), 'membrana': ('membrana', 'f', 0), 'discus': ('disco', 'm', 0), 'meniscus': ('menisco', 'm', 0),
 'gyrus': ('circunvolución', 'f', 0), 'gyri': ('circunvoluciones', 'f', 1), 'sulcus': ('surco', 'm', 0), 'sulci': ('surcos', 'm', 1), 'lobus': ('lóbulo', 'm', 0), 'lobi': ('lóbulos', 'm', 1), 'lobulus': ('lobulillo', 'm', 0),
 'nucleus': ('núcleo', 'm', 0), 'nuclei': ('núcleos', 'm', 1), 'tractus': ('tracto', 'm', 0), 'fasciculus': ('fascículo', 'm', 0), 'funiculus': ('cordón', 'm', 0), 'pedunculus': ('pedúnculo', 'm', 0),
 'ganglion': ('ganglio', 'm', 0), 'ganglia': ('ganglios', 'm', 1), 'plexus': ('plexo', 'm', 0), 'truncus': ('tronco', 'm', 0), 'trunci': ('troncos', 'm', 1), 'trucus': ('tronco', 'm', 0), 'radix': ('raíz', 'f', 0), 'radices': ('raíces', 'f', 1),
 'divisio': ('división', 'f', 0), 'bifurcatio': ('bifurcación', 'f', 0), 'bifurcation': ('bifurcación', 'f', 0), 'arcus': ('arco', 'm', 0), 'rete': ('red', 'f', 0), 'sinus': ('seno', 'm', 0), 'confluens': ('confluencia', 'f', 0),
 'glandula': ('glándula', 'f', 0), 'glandulae': ('glándulas', 'f', 1), 'ductus': ('conducto', 'm', 0), 'canalis': ('conducto', 'm', 0), 'canales': ('conductos', 'm', 1), 'canaliculus': ('canalículo', 'm', 0),
 'cartilago': ('cartílago', 'm', 0), 'cartilagines': ('cartílagos', 'm', 1), 'costa': ('costilla', 'f', 0), 'costae': ('costillas', 'f', 1), 'vertebra': ('vértebra', 'f', 0), 'vertebrae': ('vértebras', 'f', 1),
 'phalanx': ('falange', 'f', 0), 'phalanges': ('falanges', 'f', 1), 'dens': ('diente', 'm', 0), 'dentes': ('dientes', 'm', 1), 'processus': ('apófisis', 'f', 0), 'cornu': ('asta', 'f', 0), 'crus': ('pilar', 'm', 0),
 'segmentum': ('segmento', 'm', 0), 'segmenta': ('segmentos', 'm', 1), 'zona': ('zona', 'f', 0), 'lamina': ('lámina', 'f', 0), 'linea': ('línea', 'f', 0), 'tunica': ('túnica', 'f', 0), 'folium': ('folium', 'm', 0),
 'valva': ('válvula', 'f', 0), 'valvula': ('valva', 'f', 0), 'cuspis': ('cúspide', 'f', 0), 'atrium': ('atrio', 'm', 0), 'ventriculus': ('ventrículo', 'm', 0), 'septum': ('tabique', 'm', 0), 'auricula': ('orejuela', 'f', 0),
 'cor': ('corazón', 'm', 0), 'pulmo': ('pulmón', 'm', 0), 'pulmones': ('pulmones', 'm', 1), 'hepar': ('hígado', 'm', 0), 'lien': ('bazo', 'm', 0), 'ren': ('riñón', 'm', 0), 'renes': ('riñones', 'm', 1), 'gaster': ('estómago', 'm', 0),
 'oesophagus': ('esófago', 'm', 0), 'duodenum': ('duodeno', 'm', 0), 'jejunum': ('yeyuno', 'm', 0), 'ileum': ('íleon', 'm', 0), 'colon': ('colon', 'm', 0), 'intestinum': ('intestino', 'm', 0), 'rectum': ('recto', 'm', 0),
 'appendix': ('apéndice', 'm', 0), 'mesoappendix': ('mesoapéndice', 'm', 0), 'mesocolon': ('mesocolon', 'm', 0), 'omentum': ('epiplón', 'm', 0), 'peritoneum': ('peritoneo', 'm', 0), 'pancreas': ('páncreas', 'm', 0),
 'vesica': ('vejiga', 'f', 0), 'ureter': ('uréter', 'm', 0), 'urethra': ('uretra', 'f', 0), 'prostata': ('próstata', 'f', 0), 'testis': ('testículo', 'm', 0), 'epididymis': ('epidídimo', 'm', 0), 'penis': ('pene', 'm', 0),
 'glans': ('glande', 'm', 0), 'scrotum': ('escroto', 'm', 0), 'larynx': ('laringe', 'f', 0), 'pharynx': ('faringe', 'f', 0), 'trachea': ('tráquea', 'f', 0), 'bronchus': ('bronquio', 'm', 0), 'bronchi': ('bronquios', 'm', 1),
 'lingua': ('lengua', 'f', 0), 'palatum': ('paladar', 'm', 0), 'uvula': ('úvula', 'f', 0), 'tonsilla': ('amígdala', 'f', 0), 'gingiva': ('encía', 'f', 0), 'epiglottis': ('epiglotis', 'f', 0), 'nasus': ('nariz', 'f', 0),
 'oculus': ('ojo', 'm', 0), 'bulbus': ('bulbo', 'm', 0), 'cornea': ('córnea', 'f', 0), 'sclera': ('esclerótica', 'f', 0), 'iris': ('iris', 'm', 0), 'lens': ('cristalino', 'm', 0), 'retina': ('retina', 'f', 0), 'auris': ('oído', 'm', 0),
 'cochlea': ('cóclea', 'f', 0), 'malleus': ('martillo', 'm', 0), 'incus': ('yunque', 'm', 0), 'stapes': ('estribo', 'm', 0), 'chorda': ('cuerda', 'f', 0), 'encephalon': ('encéfalo', 'm', 0), 'cerebrum': ('cerebro', 'm', 0),
 'cerebellum': ('cerebelo', 'm', 0), 'telencephalon': ('telencéfalo', 'm', 0), 'diencephalon': ('diencéfalo', 'm', 0), 'mesencephalon': ('mesencéfalo', 'm', 0), 'pons': ('puente (protuberancia)', 'm', 0),
 'medulla': ('médula', 'f', 0), 'thalamus': ('tálamo', 'm', 0), 'hypothalamus': ('hipotálamo', 'm', 0), 'hypophysis': ('hipófisis', 'f', 0), 'adenohypophysis': ('adenohipófisis', 'f', 0), 'neurohypophysis': ('neurohipófisis', 'f', 0),
 'hippocampus': ('hipocampo', 'm', 0), 'insula': ('ínsula', 'f', 0), 'putamen': ('putamen', 'm', 0), 'globus': ('globo', 'm', 0), 'striatum': ('estriado', 'm', 0), 'corpus': ('cuerpo', 'm', 0), 'cortex': ('corteza', 'f', 0),
 'substantia': ('sustancia', 'f', 0), 'colliculus': ('colículo', 'm', 0), 'habenula': ('habénula', 'f', 0), 'fornix': ('fórnix', 'm', 0), 'commissura': ('comisura', 'f', 0), 'chiasma': ('quiasma', 'm', 0), 'stria': ('estría', 'f', 0),
 'tectum': ('techo', 'm', 0), 'tegmentum': ('tegmento', 'm', 0), 'oliva': ('oliva', 'f', 0), 'pyramis': ('pirámide', 'f', 0), 'pyramides': ('pirámides', 'f', 1), 'flocculus': ('flóculo', 'm', 0), 'nodulus': ('nódulo', 'm', 0),
 'culmen': ('culmen', 'm', 0), 'declive': ('declive', 'm', 0), 'cuneus': ('cuña (cuneus)', 'f', 0), 'precuneus': ('precuña', 'f', 0), 'lingula': ('língula', 'f', 0), 'vermis': ('vermis', 'm', 0), 'aquaeductus': ('acueducto', 'm', 0),
 'meninges': ('meninges', 'f', 1), 'leptomeninges': ('leptomeninges', 'f', 1), 'dura': ('duramadre', 'f', 0), 'pia': ('piamadre', 'f', 0), 'falx': ('hoz', 'f', 0), 'tentorium': ('tienda', 'f', 0), 'cauda': ('cola', 'f', 0),
 'cranium': ('cráneo', 'm', 0), 'mandibula': ('mandíbula', 'f', 0), 'maxilla': ('maxilar', 'm', 0), 'vomer': ('vómer', 'm', 0), 'clavicula': ('clavícula', 'f', 0), 'scapula': ('escápula', 'f', 0), 'humerus': ('húmero', 'm', 0),
 'radius': ('radio', 'm', 0), 'ulna': ('cúbito (ulna)', 'm', 0), 'femur': ('fémur', 'm', 0), 'patella': ('rótula', 'f', 0), 'tibia': ('tibia', 'f', 0), 'fibula': ('peroné (fíbula)', 'm', 0), 'talus': ('astrágalo', 'm', 0),
 'calcaneus': ('calcáneo', 'm', 0), 'sternum': ('esternón', 'm', 0), 'manubrium': ('manubrio', 'm', 0), 'atlas': ('atlas', 'm', 0), 'axis': ('axis', 'm', 0), 'sacrum': ('sacro', 'm', 0), 'skeleton': ('esqueleto', 'm', 0),
 'labrum': ('rodete', 'm', 0), 'anulus': ('anillo', 'm', 0), 'retinaculum': ('retináculo', 'm', 0), 'aponeurosis': ('aponeurosis', 'f', 0), 'galea': ('gálea', 'f', 0), 'symphysis': ('sínfisis', 'f', 0),
 'syndesmosis': ('sindesmosis', 'f', 0), 'syndesmoses': ('sindesmosis', 'f', 1), 'juncturae': ('uniones', 'f', 1), 'tuber': ('tuberosidad', 'f', 0), 'tuba': ('trompa', 'f', 0), 'trochlea': ('tróclea', 'f', 0),
 'fossa': ('fosa', 'f', 0), 'hilum': ('hilio', 'm', 0), 'basis': ('base', 'f', 0), 'polus': ('polo', 'm', 0), 'facies': ('cara', 'f', 0), 'apex': ('vértice', 'm', 0), 'margo': ('borde', 'm', 0), 'planum': ('plano', 'm', 0),
 'complexus': ('complejo', 'm', 0), 'apparatus': ('aparato', 'm', 0), 'systema': ('sistema', 'm', 0), 'systemata': ('sistemas', 'm', 1), 'sistema': ('sistema', 'm', 0), 'organa': ('órganos', 'm', 1), 'structurae': ('estructuras', 'f', 1),
 'columna': ('columna', 'f', 0), 'columnae': ('columnas', 'f', 1), 'papillae': ('papilas', 'f', 1), 'cellulae': ('celdillas', 'f', 1), 'calices': ('cálices', 'm', 1), 'camera': ('cámara', 'f', 0), 'cavitas': ('cavidad', 'f', 0),
 'saccus': ('saco', 'm', 0), 'ampulla': ('ampolla', 'f', 0), 'scala': ('rampa', 'f', 0), 'vestibulum': ('vestíbulo', 'm', 0), 'stoma': ('estoma', 'm', 0), 'parietes': ('paredes', 'f', 1), 'fibrae': ('fibras', 'f', 1),
 'compartimentum': ('compartimento', 'm', 0), 'affluentes': ('afluentes', 'm', 1), 'taenia': ('tenia', 'f', 0), 'taeniae': ('tenias', 'f', 1), 'ala': ('ala', 'f', 0), 'concha': ('cornete', 'm', 0), 'thymus': ('timo', 'm', 0),
 'aorta': ('aorta', 'f', 0), 'carotis': ('carótida', 'f', 0), 'iliopsoas': ('iliopsoas', 'm', 0), 'psoas': ('psoas', 'm', 0), 'platysma': ('platisma', 'm', 0), 'diaphragma': ('diafragma', 'm', 0), 'sphincter': ('esfínter', 'm', 0),
 'constrictor': ('constrictor', 'm', 0), 'levator': ('elevador', 'm', 0), 'levatores': ('elevadores', 'm', 1), 'depressor': ('depresor', 'm', 0), 'flexor': ('flexor', 'm', 0), 'extensor': ('extensor', 'm', 0),
 'abductor': ('abductor', 'm', 0), 'adductor': ('aductor', 'm', 0), 'tensor': ('tensor', 'm', 0), 'supinator': ('supinador', 'm', 0), 'pronator': ('pronador', 'm', 0), 'obturator': ('obturador', 'm', 0), 'erector': ('erector', 'm', 0),
 'rotatores': ('rotadores', 'm', 1), 'opponens': ('oponente', 'm', 0), 'corrugator': ('corrugador', 'm', 0), 'bucinator': ('buccinador', 'm', 0), 'procerus': ('prócer', 'm', 0), 'risorius': ('risorio', 'm', 0),
 'mentalis': ('mentoniano', 'm', 0), 'multifidus': ('multífido', 'm', 0), 'multifidi': ('multífidos', 'm', 1), 'teres': ('redondo', 'm', 0), 'gracilis': ('grácil', 'm', 0), 'sartorius': ('sartorio', 'm', 0),
 'pectineus': ('pectíneo', 'm', 0), 'soleus': ('sóleo', 'm', 0), 'popliteus': ('poplíteo', 'm', 0), 'trapezius': ('trapecio', 'm', 0), 'latissimus': ('dorsal ancho', 'm', 0), 'serratus': ('serrato', 'm', 0),
 'rhomboideus': ('romboides', 'm', 0), 'splenius': ('esplenio', 'm', 0), 'semispinalis': ('semiespinoso', 'm', 0), 'longissimus': ('longísimo', 'm', 0), 'iliocostalis': ('iliocostal', 'm', 0), 'scalenus': ('escaleno', 'm', 0),
 'anconeus': ('ancóneo', 'm', 0), 'coracobrachialis': ('coracobraquial', 'm', 0), 'brachioradialis': ('braquiorradial', 'm', 0), 'gemellus': ('gemelo', 'm', 0), 'piriformis': ('piriforme', 'm', 0), 'vastus': ('vasto', 'm', 0),
 'gastrocnemius': ('gastrocnemio', 'm', 0), 'semitendinosus': ('semitendinoso', 'm', 0), 'semimembranosus': ('semimembranoso', 'm', 0), 'quadratus': ('cuadrado', 'm', 0), 'rectus': ('recto', 'm', 0), 'obliquus': ('oblicuo', 'm', 0),
 'transversus': ('transverso', 'm', 0), 'biceps': ('bíceps', 'm', 0), 'triceps': ('tríceps', 'm', 0), 'deltoideus': ('deltoides', 'm', 0), 'supraspinatus': ('supraespinoso', 'm', 0), 'infraspinatus': ('infraespinoso', 'm', 0),
 'subscapularis': ('subescapular', 'm', 0), 'subclavius': ('subclavio', 'm', 0), 'masseter': ('masetero', 'm', 0), 'temporalis': ('temporal', 'm', 0), 'epicranius': ('epicraneal', 'm', 0), 'orbicularis': ('orbicular', 'm', 0),
 'zygomaticus': ('cigomático', 'm', 0), 'nasalis': ('nasal', 'm', 0), 'genioglossus': ('geniogloso', 'm', 0), 'hyoglossus': ('hiogloso', 'm', 0), 'mylohyoideus': ('milohioideo', 'm', 0), 'geniohyoideus': ('genihioideo', 'm', 0),
 'digastricus': ('digástrico', 'm', 0), 'stylohyoideus': ('estilohioideo', 'm', 0), 'omohyoideus': ('omohioideo', 'm', 0), 'sternohyoideus': ('esternohioideo', 'm', 0), 'sternothyreoideus': ('esternotiroideo', 'm', 0),
 'thyreohyoideus': ('tirohioideo', 'm', 0), 'sternocleidomastoideus': ('esternocleidomastoideo', 'm', 0), 'stylopharyngeus': ('estilofaríngeo', 'm', 0), 'palatopharyngeus': ('palatofaríngeo', 'm', 0),
 'iliacus': ('ilíaco', 'm', 0), 'coccygeus': ('coccígeo', 'm', 0), 'iliococcygeus': ('iliococcígeo', 'm', 0), 'pubococcygeus': ('pubococcígeo', 'm', 0), 'pyramidalis': ('piramidal', 'm', 0), 'subcostalis': ('subcostal', 'm', 0),
 'cremaster': ('cremáster', 'm', 0), 'plantaris': ('plantar delgado', 'm', 0), 'tibialis': ('tibial', 'm', 0), 'fibularis': ('peroneo (fibular)', 'm', 0), 'palmaris': ('palmar', 'm', 0), 'brachialis': ('braquial', 'm', 0),
 'interossei': ('interóseos', 'm', 1), 'lumbricales': ('lumbricales', 'm', 1), 'intercostales': ('intercostales', 'm', 1), 'interspinales': ('interespinosos', 'm', 1), 'interspinalia': ('interespinosos', 'm', 1),
 'lens': ('cristalino', 'm', 0), 'arbor': ('árbol', 'm', 0), 'spina': ('espina', 'f', 0), 'tendines': ('tendones', 'm', 1), 'nuchae': ('de la nuca', 'f', 0), 'skeletale': ('esquelético', 'm', 0), 'fontale': ('frontal', 'm', 0),
}
# ---------------------------------------------------------------- genitivos: latín → (frase, género, plural)
G = {
 'musculi': ('del músculo', 'm', 0), 'musculorum': ('de los músculos', 'm', 1), 'arteriae': ('de la arteria', 'f', 0), 'arteriarum': ('de las arterias', 'f', 1), 'venae': ('de la vena', 'f', 0), 'nervi': ('del nervio', 'm', 0),
 'nervorum': ('de los nervios', 'm', 1), 'rami': ('del ramo', 'm', 0), 'ossis': ('del hueso', 'm', 0), 'ligamenti': ('del ligamento', 'm', 0), 'tendinis': ('del tendón', 'm', 0), 'tendinum': ('de los tendones', 'm', 1),
 'articulationis': ('de la articulación', 'f', 0), 'articuli': ('de la articulación', 'f', 0), 'partis': ('de la parte', 'f', 0), 'cartilaginis': ('del cartílago', 'm', 0), 'costae': ('de la costilla', 'f', 0), 'costarum': ('de las costillas', 'f', 1),
 'oculi': ('del ojo', 'm', 0), 'oris': ('de la boca', 'f', 0), 'nasi': ('de la nariz', 'f', 0), 'labii': ('del labio', 'm', 0), 'anguli': ('del ángulo', 'm', 0), 'supercilii': ('de la ceja', 'f', 0), 'palpebrae': ('del párpado', 'm', 0),
 'faciei': ('de la cara', 'f', 0), 'capitis': ('de la cabeza', 'f', 0), 'colli': ('del cuello', 'm', 0), 'cervicis': ('del cuello', 'm', 0), 'thoracis': ('del tórax', 'm', 0), 'abdominis': ('del abdomen', 'm', 0), 'dorsi': ('del dorso', 'm', 0),
 'lumborum': ('lumbar', 'm', 0), 'pelvis': ('de la pelvis', 'f', 0), 'perinei': ('del periné', 'm', 0), 'brachii': ('del brazo', 'm', 0), 'antebrachii': ('del antebrazo', 'm', 0), 'manus': ('de la mano', 'f', 0), 'cubiti': ('del codo', 'm', 0),
 'carpi': ('del carpo', 'm', 0), 'metacarpi': ('del metacarpo', 'm', 0), 'metarcapi': ('del metacarpo', 'm', 0), 'digiti': ('del dedo', 'm', 0), 'digitorum': ('de los dedos', 'm', 1), 'pollicis': ('del pulgar', 'm', 0), 'indicis': ('del índice', 'm', 0),
 'femoris': ('del muslo', 'm', 0), 'genus': ('de la rodilla', 'f', 0), 'cruris': ('de la pierna', 'f', 0), 'pedis': ('del pie', 'm', 0), 'tarsi': ('del tarso', 'm', 0), 'metatarsi': ('del metatarso', 'm', 0), 'hallucis': ('del dedo gordo', 'm', 0),
 'plantae': ('de la planta', 'f', 0), 'surae': ('de la pantorrilla', 'f', 0), 'coxae': ('de la cadera', 'f', 0), 'scapulae': ('de la escápula', 'f', 0), 'humeri': ('del húmero', 'm', 0), 'radii': ('del radio', 'm', 0),
 'tibiae': ('de la tibia', 'f', 0), 'fibulae': ('del peroné', 'm', 0), 'patellae': ('de la rótula', 'f', 0), 'tali': ('del astrágalo', 'm', 0), 'calcanei': ('del calcáneo', 'm', 0), 'sterni': ('del esternón', 'm', 0),
 'coccygis': ('del cóccix', 'm', 0), 'cranii': ('del cráneo', 'm', 0), 'mandibulae': ('de la mandíbula', 'f', 0), 'palati': ('del paladar', 'm', 0), 'linguae': ('de la lengua', 'f', 0), 'uvulae': ('de la úvula', 'f', 0),
 'pharyngis': ('de la faringe', 'f', 0), 'laryngis': ('de la laringe', 'f', 0), 'tympani': ('del tímpano', 'm', 0), 'auris': ('del oído', 'm', 0), 'bulbi': ('del globo ocular', 'm', 0), 'retinae': ('de la retina', 'f', 0),
 'cordis': ('del corazón', 'm', 0), 'aortae': ('de la aorta', 'f', 0), 'pulmonis': ('del pulmón', 'm', 0), 'hepatis': ('del hígado', 'm', 0), 'renis': ('del riñón', 'm', 0), 'renum': ('de los riñones', 'm', 1), 'gastris': ('del estómago', 'm', 0),
 'ventriculi': ('del ventrículo', 'm', 0), 'coli': ('del colon', 'm', 0), 'ani': ('del ano', 'm', 0), 'penis': ('del pene', 'm', 0), 'thymi': ('del timo', 'm', 0), 'vestibuli': ('del vestíbulo', 'm', 0), 'valvae': ('de la válvula', 'f', 0),
 'cerebri': ('del cerebro', 'm', 0), 'cerebelli': ('del cerebelo', 'm', 0), 'encephali': ('del encéfalo', 'm', 0), 'telencephali': ('del telencéfalo', 'm', 0), 'diencephali': ('del diencéfalo', 'm', 0), 'mesencephali': ('del mesencéfalo', 'm', 0),
 'pontis': ('del puente', 'm', 0), 'medullae': ('de la médula', 'f', 0), 'thalami': ('del tálamo', 'm', 0), 'hippocampi': ('del hipocampo', 'm', 0), 'insulae': ('de la ínsula', 'f', 0), 'cinguli': ('del cíngulo', 'm', 0),
 'tegmenti': ('del tegmento', 'm', 0), 'pedunculi': ('del pedúnculo', 'm', 0), 'flocculi': ('del flóculo', 'm', 0), 'lobuli': ('del lobulillo', 'm', 0), 'gyri': ('de la circunvolución', 'f', 0), 'fasciculi': ('del fascículo', 'm', 0),
 'trunci': ('del tronco', 'm', 0), 'plexus': ('del plexo', 'm', 0), 'sympathici': ('simpático', 'm', 0), 'vagi': ('vago', 'm', 0), 'trigemini': ('trigémino', 'm', 0), 'hypoglossi': ('hipogloso', 'm', 0), 'oculomotorii': ('oculomotor', 'm', 0),
 'abducentis': ('abducens', 'm', 0), 'portae': ('porta', 'f', 0), 'systematis': ('del sistema', 'm', 0), 'sinuum': ('de los senos', 'm', 1), 'columnae': ('de la columna', 'f', 0), 'spinae': ('de la columna', 'f', 0), 'vertebrae': ('de la vértebra', 'f', 0),
 'acetabuli': ('del acetábulo', 'm', 0), 'malleoli': ('del maléolo', 'm', 0), 'tuberositatis': ('de la tuberosidad', 'f', 0), 'compartimenti': ('del compartimento', 'm', 0), 'divisionis': ('de la división', 'f', 0), 'segm': ('del segmento', 'm', 0),
 'canalis': ('del conducto', 'm', 0), 'canaliculi': ('del canalículo', 'm', 0), 'matris': ('madre', 'f', 0), 'durae': ('de la duramadre', 'f', 0), 'membri': ('del miembro', 'm', 0), 'sinis': ('del seno', 'm', 0), 'vermis': ('del vermis', 'm', 0),
 'nuchae': ('de la nuca', 'f', 0), 'masseteris': ('del masetero', 'm', 0), 'trapezii': ('del trapecio', 'm', 0), 'deltoidei': ('del deltoides', 'm', 0), 'sartorii': ('del sartorio', 'm', 0), 'bicipitis': ('del bíceps', 'm', 0),
 'tricipitis': ('del tríceps', 'm', 0), 'gastrocnemii': ('del gastrocnemio', 'm', 0), 'semimembranosi': ('del semimembranoso', 'm', 0), 'splenii': ('del esplenio', 'm', 0), 'longissimi': ('del longísimo', 'm', 0), 'infraspinati': ('del infraespinoso', 'm', 0),
 'quadrati': ('del cuadrado', 'm', 0), 'poplitei': ('del poplíteo', 'm', 0), 'digastrici': ('del digástrico', 'm', 0), 'pronatoris': ('del pronador', 'm', 0), 'adductoris': ('del aductor', 'm', 0), 'extensoris': ('del extensor', 'm', 0),
 'flexoris': ('del flexor', 'm', 0), 'levatoris': ('del elevador', 'm', 0), 'obturatoris': ('del obturador', 'm', 0), 'teretis': ('redondo', 'm', 0), 'intertransversariorum': ('de los intertransversos', 'm', 1), 'iliopsoae': ('del iliopsoas', 'm', 0),
 'pterygoidei': ('pterigoideo', 'm', 0), 'arytenoidei': ('aritenoideo', 'm', 0), 'cricothyreoidei': ('cricotiroideo', 'm', 0), 'thyreoarytenoidei': ('tiroaritenoideo', 'm', 0), 'infrahyoidei': ('infrahioideos', 'm', 1), 'suprahyoidei': ('suprahioideos', 'm', 1),
 'masticatorii': ('masticadores', 'm', 1), 'mastoidei': ('mastoideo', 'm', 0), 'projectionis': ('de proyección', 'f', 0), 'flexorium': ('de los flexores', 'm', 1), 'flexorum': ('de los flexores', 'm', 1), 'extensorium': ('de los extensores', 'm', 1),
 'lumbalium': ('lumbares', 'm', 1), 'metatarsearum': ('metatarsianas', 'f', 1), 'interphalangelorum': ('interfalángicas', 'f', 1), 'cutanei': ('cutáneo', 'm', 0), 'mediani': ('mediano', 'm', 0), 'sapheni': ('safeno', 'm', 0),
}
# ---------------------------------------------------------------- adjetivos irregulares: latín (lema o forma) → (masc, fem)
A = {
 'major': ('mayor', 'mayor'), 'maior': ('mayor', 'mayor'), 'maius': ('mayor', 'mayor'), 'majores': ('mayor', 'mayor'), 'majoris': ('mayor', 'mayor'), 'magnus': ('mayor', 'mayor'), 'magna': ('magna', 'magna'),
 'minor': ('menor', 'menor'), 'minus': ('menor', 'menor'), 'minores': ('menor', 'menor'), 'minimus': ('mínimo', 'mínima'), 'minimi': ('meñique', 'meñique'), 'maximus': ('mayor', 'mayor'), 'maximi': ('mayor', 'mayor'), 'medius': ('medio', 'media'),
 'longus': ('largo', 'larga'), 'longum': ('largo', 'larga'), 'longi': ('largo', 'larga'), 'longae': ('largo', 'larga'), 'brevis': ('corto', 'corta'), 'breve': ('corto', 'corta'), 'breves': ('corto', 'corta'),
 'dexter': ('derecho', 'derecha'), 'dextra': ('derecho', 'derecha'), 'dextrum': ('derecho', 'derecha'), 'dextri': ('derecho', 'derecha'), 'dextrae': ('derecho', 'derecha'),
 'sinister': ('izquierdo', 'izquierda'), 'sinistra': ('izquierdo', 'izquierda'), 'sinistrum': ('izquierdo', 'izquierda'), 'sinistri': ('izquierdo', 'izquierda'), 'sinistrae': ('izquierdo', 'izquierda'),
 'profundus': ('profundo', 'profunda'), 'profunda': ('profundo', 'profunda'), 'profundum': ('profundo', 'profunda'), 'profundi': ('profundo', 'profunda'), 'externus': ('externo', 'externa'), 'externa': ('externo', 'externa'),
 'externi': ('externo', 'externa'), 'internus': ('interno', 'interna'), 'interna': ('interno', 'interna'), 'interni': ('interno', 'interna'), 'internae': ('interno', 'interna'), 'intimi': ('íntimo', 'íntima'), 'extemae': ('externo', 'externa'),
 'communis': ('común', 'común'), 'commune': ('común', 'común'), 'communes': ('común', 'común'), 'communicans': ('comunicante', 'comunicante'), 'ascendens': ('ascendente', 'ascendente'), 'descendens': ('descendente', 'descendente'),
 'recurrens': ('recurrente', 'recurrente'), 'deferens': ('deferente', 'deferente'), 'fluctuantes': ('flotante', 'flotante'), 'investiens': ('de revestimiento', 'de revestimiento'), 'perforantes': ('perforante', 'perforante'),
 'prima': ('primero', 'primera'), 'primus': ('primero', 'primera'), 'primum': ('primero', 'primera'), 'primae': ('primero', 'primera'), 'secunda': ('segundo', 'segunda'), 'secundus': ('segundo', 'segunda'), 'secundum': ('segundo', 'segunda'), 'scundum': ('segundo', 'segunda'), 'secundae': ('segundo', 'segunda'),
 'tertia': ('tercero', 'tercera'), 'tertius': ('tercero', 'tercera'), 'tertium': ('tercero', 'tercera'), 'tertiae': ('tercero', 'tercera'), 'quarta': ('cuarto', 'cuarta'), 'quartus': ('cuarto', 'cuarta'), 'quartum': ('cuarto', 'cuarta'), 'quarti': ('cuarto', 'cuarta'), 'quatum': ('cuarto', 'cuarta'),
 'quinta': ('quinto', 'quinta'), 'quinti': ('quinto', 'quinta'), 'quintum': ('quinto', 'quinta'), 'sexta': ('sexto', 'sexta'), 'sextae': ('sexto', 'sexta'), 'septima': ('séptimo', 'séptima'), 'septimi': ('séptimo', 'séptima'),
 'octava': ('octavo', 'octava'), 'octavae': ('octavo', 'octava'), 'nona': ('noveno', 'novena'), 'nonae': ('noveno', 'novena'), 'decima': ('décimo', 'décima'), 'decimae': ('décimo', 'décima'), 'undecima': ('undécimo', 'undécima'), 'duodecima': ('duodécimo', 'duodécima'),
 'verae': ('verdadero', 'verdadera'), 'spuriae': ('falso', 'falsa'), 'alba': ('blanco', 'blanca'), 'grisea': ('gris', 'gris'), 'nigra': ('negro', 'negra'), 'ruber': ('rojo', 'roja'), 'flava': ('amarillo', 'amarilla'), 'lata': ('ancho', 'ancha'),
 'latae': ('lata', 'lata'), 'latissimus': ('ancho', 'ancha'), 'parva': ('pequeño', 'pequeña'), 'recta': ('recto', 'recta'), 'rectus': ('recto', 'recta'), 'obliqua': ('oblicuo', 'oblicua'), 'obliquus': ('oblicuo', 'oblicua'), 'obliqui': ('oblicuo', 'oblicua'), 'obliquum': ('oblicuo', 'oblicua'),
 'transversa': ('transverso', 'transversa'), 'transversus': ('transverso', 'transversa'), 'transversum': ('transverso', 'transversa'), 'transversi': ('transverso', 'transversa'), 'transversae': ('transverso', 'transversa'),
 'teres': ('redondo', 'redonda'), 'quadratus': ('cuadrado', 'cuadrada'), 'quadratum': ('cuadrado', 'cuadrada'), 'triangularis': ('triangular', 'triangular'), 'quadrangularis': ('cuadrangular', 'cuadrangular'),
 'mollis': ('blando', 'blanda'), 'molle': ('blando', 'blanda'), 'crassum': ('grueso', 'gruesa'), 'tenue': ('delgado', 'delgada'), 'libera': ('libre', 'libre'), 'liberae': ('libre', 'libre'), 'propria': ('propio', 'propia'), 'proprius': ('propio', 'propia'),
 'propriae': ('propio', 'propia'), 'proprii': ('propio', 'propia'), 'suprema': ('supremo', 'suprema'), 'principalis': ('principal', 'principal'), 'accessorius': ('accesorio', 'accesoria'), 'accessoria': ('accesorio', 'accesoria'),
 'accessorii': ('accesorio', 'accesoria'), 'accessoriae': ('accesorio', 'accesoria'), 'vermiformis': ('vermiforme', 'vermiforme'), 'piriformis': ('piriforme', 'piriforme'), 'lentiformis': ('lenticular', 'lenticular'),
 'equina': ('de caballo', 'de caballo'), 'caninus': ('canino', 'canina'), 'incisivus': ('incisivo', 'incisiva'), 'molaris': ('molar', 'molar'), 'premolaris': ('premolar', 'premolar'), 'pallidus': ('pálido', 'pálida'),
 'striatum': ('estriado', 'estriada'), 'callosum': ('calloso', 'callosa'), 'pellucidum': ('pelúcido', 'pelúcida'), 'oblongata': ('oblongada', 'oblongada'), 'oblongatae': ('oblongada', 'oblongada'), 'cuneatus': ('cuneiforme', 'cuneiforme'),
 'masculina': ('masculino', 'masculina'), 'masculinum': ('masculino', 'masculino'), 'genitalia': ('genitales', 'genitales'), 'motoria': ('motor', 'motora'), 'sensoria': ('sensitivo', 'sensitiva'), 'nervosum': ('nervioso', 'nerviosa'),
 'nervosi': ('nervioso', 'nerviosa'), 'digestorium': ('digestivo', 'digestiva'), 'digestorius': ('digestivo', 'digestiva'), 'respiratorium': ('respiratorio', 'respiratoria'), 'urinarium': ('urinario', 'urinaria'), 'urinaria': ('urinario', 'urinaria'),
 'osseum': ('óseo', 'ósea'), 'venosum': ('venoso', 'venosa'), 'venosus': ('venoso', 'venosa'), 'arteriosum': ('arterioso', 'arteriosa'), 'arteriosus': ('arterioso', 'arteriosa'), 'cavernosum': ('cavernoso', 'cavernosa'), 'cavernosus': ('cavernoso', 'cavernosa'),
 'spongiosum': ('esponjoso', 'esponjosa'), 'mucosa': ('mucosa', 'mucosa'), 'fibrosa': ('fibroso', 'fibrosa'), 'fibrosae': ('fibroso', 'fibrosa'), 'adiposum': ('adiposo', 'adiposa'), 'pulposus': ('pulposo', 'pulposa'),
 'decussatum': ('cruzado', 'cruzada'), 'cruciatum': ('cruzado', 'cruzada'), 'radiatum': ('radiado', 'radiada'), 'arcuatum': ('arqueado', 'arqueada'), 'arcuata': ('arqueado', 'arqueada'), 'anulare': ('anular', 'anular'),
 'conoideum': ('conoideo', 'conoidea'), 'triquetrum': ('piramidal', 'piramidal'), 'hamatum': ('ganchoso', 'ganchosa'), 'capitatum': ('grande (capitado)', 'grande'), 'lunatum': ('semilunar', 'semilunar'), 'pisiforme': ('pisiforme', 'pisiforme'),
 'trapezium': ('trapecio', 'trapecio'), 'trapezoideum': ('trapezoide', 'trapezoide'), 'scaphoideum': ('escafoides', 'escafoides'), 'naviculare': ('navicular', 'navicular'), 'cuboideum': ('cuboides', 'cuboides'), 'cuneiforme': ('cuneiforme', 'cuneiforme'),
 'zygomaticum': ('cigomático', 'cigomática'), 'ethmoideum': ('etmoides', 'etmoidal'), 'sphenoideum': ('esfenoides', 'esfenoidal'), 'hyoideum': ('hioides', 'hioidea'), 'sacrum': ('sacro', 'sacra'), 'temporale': ('temporal', 'temporal'),
 'frontale': ('frontal', 'frontal'), 'parietale': ('parietal', 'parietal'), 'occipitale': ('occipital', 'occipital'), 'nasale': ('nasal', 'nasal'), 'lacrimale': ('lagrimal', 'lagrimal'), 'palatinum': ('palatino', 'palatina'),
 'sup': ('superior', 'superior'), 'inf': ('inferior', 'inferior'), 'ant': ('anterior', 'anterior'), 'med': ('medial', 'medial'), 'lat': ('lateral', 'lateral'), 'prox': ('proximal', 'proximal'), 'ext': ('externo', 'externa'),
 'dors': ('dorsal', 'dorsal'), 'superfciales': ('superficial', 'superficial'), 'suprioris': ('superior', 'superior'), 'latérales': ('lateral', 'lateral'), 'viscérales': ('visceral', 'visceral'), 'pariétales': ('parietal', 'parietal'), 'paratrachéales': ('paratraqueal', 'paratraqueal'),
 'visceraies': ('visceral', 'visceral'), 'parietaies': ('parietal', 'parietal'), 'mediastinaies': ('mediastínico', 'mediastínica'), 'iymphoidei': ('linfático', 'linfática'), 'lymphoidei': ('linfático', 'linfática'), 'lymphoideus': ('linfático', 'linfática'),
 'lymphoidea': ('linfoide', 'linfoide'), 'lymphoideiparietaies': ('linfáticos parietales', 'linfáticas parietales'), 'lymphoideipulmonales': ('linfáticos pulmonares', 'linfáticas pulmonares'), 'coeiiacus': ('celíaco', 'celíaca'), 'coeliaci': ('celíaco', 'celíaca'),
 'coeliacus': ('celíaco', 'celíaca'), 'mammillare': ('mamilar', 'mamilar'), 'hemiazyga': ('hemiácigos', 'hemiácigos'), 'azyga': ('ácigos', 'ácigos'), 'basilica': ('basílica', 'basílica'), 'cephalica': ('cefálica', 'cefálica'), 'saphena': ('safena', 'safena'),
 'serratus': ('serrato', 'serrata'), 'cuffiae': ('del manguito', 'del manguito'), 'genitale': ('genital', 'genital'), 'endocrinae': ('endocrina', 'endocrina'), 'autonomica': ('autónomo', 'autónoma'), 'autonomicae': ('autónomo', 'autónoma'),
 'peripherici': ('periférico', 'periférica'), 'periphericum': ('periférico', 'periférica'), 'systemicae': ('sistémico', 'sistémica'), 'systematicae': ('sistémico', 'sistémica'), 'cardiovasculare': ('cardiovascular', 'cardiovascular'),
 'centrale': ('central', 'central'), 'pons': ('puente', 'puente'), 'biventer': ('biventral', 'biventral'), 'ambiguus': ('ambiguo', 'ambigua'), 'solitarii': ('solitario', 'solitaria'), 'limbicus': ('límbico', 'límbica'),
 'noncoronaria': ('no coronaria', 'no coronaria'), 'semilunaris': ('semilunar', 'semilunar'), 'semicirculares': ('semicircular', 'semicircular'), 'semicircularis': ('semicircular', 'semicircular'), 'tricuspidalis': ('tricúspide', 'tricúspide'),
 'bicipitoradialis': ('bicipitorradial', 'bicipitorradial'), 'iliopectinea': ('iliopectínea', 'iliopectínea'), 'iliopectineus': ('iliopectíneo', 'iliopectínea'), 'trochanterica': ('trocantérea', 'trocantérea'), 'triradiata': ('trirradiada', 'trirradiada'),
 'anserina': ('anserina', 'anserina'), 'musculotendineae': ('musculotendinosa', 'musculotendinosa'), 'tendineus': ('tendinoso', 'tendinosa'), 'subtendinea': ('subtendinosa', 'subtendinosa'), 'subcutanea': ('subcutáneo', 'subcutánea'),
 'cutaneus': ('cutáneo', 'cutánea'), 'interosseus': ('interóseo', 'interósea'), 'interossea': ('interóseo', 'interósea'), 'interosseum': ('interóseo', 'interósea'), 'interossei': ('interóseo', 'interósea'), 'intercostalis': ('intercostal', 'intercostal'),
 'gluteus': ('glúteo', 'glútea'), 'glutea': ('glúteo', 'glútea'), 'gluteae': ('glúteo', 'glútea'), 'glutei': ('glúteo', 'glútea'), 'deltoidea': ('deltoidea', 'deltoidea'), 'subdeltoidea': ('subdeltoidea', 'subdeltoidea'), 'deltopectorales': ('deltopectoral', 'deltopectoral'),
 'thyreoidea': ('tiroideo', 'tiroidea'), 'thyroidea': ('tiroideo', 'tiroidea'), 'thyreoidei': ('tiroideo', 'tiroidea'), 'parathyreoidea': ('paratiroides', 'paratiroides'), 'parathyreoideae': ('paratiroides', 'paratiroides'), 'parotidea': ('parótida', 'parótida'),
 'parotidei': ('parotídeo', 'parotídea'), 'parotideus': ('parotídeo', 'parotídea'), 'pancreatic': ('pancreático', 'pancreática'), 'pancreaticus': ('pancreático', 'pancreática'), 'pancreatici': ('pancreático', 'pancreática'), 'vitreum': ('vítreo', 'vítrea'),
 'opticum': ('óptico', 'óptica'), 'opticus': ('óptico', 'óptica'), 'ophthalmica': ('oftálmico', 'oftálmica'), 'ophthalmicus': ('oftálmico', 'oftálmica'), 'olfactorius': ('olfatorio', 'olfatoria'), 'oculomotorius': ('oculomotor', 'oculomotora'),
 'trochlearis': ('troclear', 'troclear'), 'trigeminus': ('trigémino', 'trigémina'), 'abducens': ('abducens', 'abducens'), 'facialis': ('facial', 'facial'), 'vestibulocochlearis': ('vestibulococlear', 'vestibulococlear'),
 'glossopharyngeus': ('glosofaríngeo', 'glosofaríngea'), 'vagus': ('vago', 'vaga'), 'hypoglossus': ('hipogloso', 'hipoglosa'), 'ischiadicus': ('ciático', 'ciática'), 'ischiadica': ('ciático', 'ciática'), 'femoralis': ('femoral', 'femoral'),
 'genitofemoralis': ('genitofemoral', 'genitofemoral'), 'iliohypogastricus': ('iliohipogástrico', 'iliohipogástrica'), 'ilioinguinalis': ('ilioinguinal', 'ilioinguinal'), 'musculocutaneus': ('musculocutáneo', 'musculocutánea'),
 'medianus': ('mediano', 'mediana'), 'mediana': ('mediano', 'mediana'), 'medianum': ('mediano', 'mediana'), 'radialis': ('radial', 'radial'), 'ulnaris': ('cubital (ulnar)', 'cubital (ulnar)'), 'saphenus': ('safeno', 'safena'),
 'suralis': ('sural', 'sural'), 'fibularis': ('peroneo (fibular)', 'peronea (fibular)'), 'fibulares': ('peroneo', 'peronea'), 'fibulare': ('peroneo', 'peronea'), 'fibularium': ('peroneos', 'peroneas'), 'tibialis': ('tibial', 'tibial'),
 'phrenica': ('frénico', 'frénica'), 'phrenici': ('frénico', 'frénica'), 'phrenicae': ('frénico', 'frénica'), 'musculoohrenica': ('musculofrénico', 'musculofrénica'), 'musculophrenicae': ('musculofrénico', 'musculofrénica'),
 'splenica': ('esplénico', 'esplénica'), 'splenici': ('esplénico', 'esplénica'), 'hepatica': ('hepático', 'hepática'), 'hepaticae': ('hepático', 'hepática'), 'hepatici': ('hepático', 'hepática'), 'gastrica': ('gástrico', 'gástrica'), 'gastrici': ('gástrico', 'gástrica'),
 'renalis': ('renal', 'renal'), 'renales': ('renal', 'renal'), 'intrarenales': ('intrarrenal', 'intrarrenal'), 'suprarenalis': ('suprarrenal', 'suprarrenal'), 'pulmonalis': ('pulmonar', 'pulmonar'), 'pulmonales': ('pulmonar', 'pulmonar'),
 'intrapulmonales': ('intrapulmonar', 'intrapulmonar'), 'coronaria': ('coronario', 'coronaria'), 'coronariae': ('coronario', 'coronaria'), 'coronarius': ('coronario', 'coronaria'), 'coron': ('coronario', 'coronaria'),
 'colica': ('cólico', 'cólica'), 'colicae': ('cólico', 'cólica'), 'colici': ('cólico', 'cólica'), 'colicus': ('cólico', 'cólica'), 'mesenterica': ('mesentérico', 'mesentérica'), 'mesenterici': ('mesentérico', 'mesentérica'),
 'iliaca': ('ilíaco', 'ilíaca'), 'iliacae': ('ilíaco', 'ilíaca'), 'iliaci': ('ilíaco', 'ilíaca'), 'iliacus': ('ilíaco', 'ilíaca'), 'epigastrica': ('epigástrico', 'epigástrica'), 'epigastricae': ('epigástrico', 'epigástrica'), 'epigastrici': ('epigástrico', 'epigástrica'),
 'thoracica': ('torácico', 'torácica'), 'thoracicae': ('torácico', 'torácica'), 'thoracici': ('torácico', 'torácica'), 'thoracicus': ('torácico', 'torácica'), 'ulnare': ('cubital', 'cubital'), 'ulnares': ('cubital', 'cubital'),
 'meningea': ('meníngeo', 'meníngea'), 'meningeae': ('meníngeo', 'meníngea'), 'meningeus': ('meníngeo', 'meníngea'), 'pharyngea': ('faríngeo', 'faríngea'), 'laryngea': ('laríngeo', 'laríngea'), 'tympanica': ('timpánico', 'timpánica'),
 'palmare': ('palmar', 'palmar'), 'plantare': ('plantar', 'plantar'), 'ilealis': ('ileal', 'ileal'), 'ileocolica': ('ileocólico', 'ileocólica'), 'ileocolicae': ('ileocólico', 'ileocólica'), 'ileocolici': ('ileocólico', 'ileocólica'),
 'sigmoideae': ('sigmoideo', 'sigmoidea'), 'sigmoidei': ('sigmoideo', 'sigmoidea'), 'sigmoideum': ('sigmoideo', 'sigmoidea'), 'sigmoideus': ('sigmoideo', 'sigmoidea'), 'cysticus': ('cístico', 'cística'), 'biliaris': ('biliar', 'biliar'), 'biliares': ('biliar', 'biliar'),
 'extrahepatici': ('extrahepático', 'extrahepática'), 'gastroomentalis': ('gastroepiploico', 'gastroepiploica'), 'gastroomentales': ('gastroepiploico', 'gastroepiploica'), 'omentalis': ('epiploico', 'epiploica'), 'mesocolica': ('mesocólico', 'mesocólica'),
 'pylorici': ('pilórico', 'pilórica'), 'retropylorici': ('retropilórico', 'retropilórica'), 'subpylorici': ('subpilórico', 'subpilórica'), 'suprapyloricus': ('suprapilórico', 'suprapilórica'), 'paracolici': ('paracólico', 'paracólica'),
 'precaecales': ('prececal', 'prececal'), 'retrocaecales': ('retrocecal', 'retrocecal'), 'juxtaintestinales': ('yuxtaintestinal', 'yuxtaintestinal'), 'juxtaoesophagei': ('yuxtaesofágico', 'yuxtaesofágica'), 'pericardiaci': ('pericárdico', 'pericárdica'),
 'prepericadiaci': ('prepericárdico', 'prepericárdica'), 'preaortici': ('preaórtico', 'preaórtica'), 'subaortici': ('subaórtico', 'subaórtica'), 'retroaortici': ('retroaórtico', 'retroaórtica'), 'aortici': ('aórtico', 'aórtica'),
 'tracheobronchiales': ('traqueobronquial', 'traqueobronquial'), 'tracheobronchialis': ('traqueobronquial', 'traqueobronquial'), 'pretracheales': ('pretraqueal', 'pretraqueal'), 'paratracheales': ('paratraqueal', 'paratraqueal'),
 'retropharyngei': ('retrofaríngeo', 'retrofaríngea'), 'jugulodigastricus': ('yugulodigástrico', 'yugulodigástrica'), 'jugularis': ('yugular', 'yugular'), 'jugulares': ('yugular', 'yugular'), 'iugularis': ('yugular', 'yugular'),
 'carotis': ('carótida', 'carótida'), 'cava': ('cava', 'cava'), 'cavales': ('cava', 'cava'), 'precavales': ('precavo', 'precava'), 'retrocavales': ('retrocavo', 'retrocava'), 'portae': ('porta', 'porta'), 'chorioideus': ('coroideo', 'coroidea'),
 'nasolabialis': ('nasolabial', 'nasolabial'), 'nasolacrimalis': ('nasolagrimal', 'nasolagrimal'), 'lacrimalis': ('lagrimal', 'lagrimal'), 'palpebralis': ('palpebral', 'palpebral'), 'labialis': ('labial', 'labial'), 'labiales': ('labial', 'labial'),
 'buccalis': ('bucal', 'bucal'), 'bucinatorius': ('buccinador', 'buccinadora'), 'oralis': ('oral', 'oral'), 'mentalis': ('mentoniano', 'mentoniana'), 'submentalis': ('submentoniano', 'submentoniana'), 'submentales': ('submentoniano', 'submentoniana'),
 'supraorbitalis': ('supraorbitario', 'supraorbitaria'), 'infraorbitalis': ('infraorbitario', 'infraorbitaria'), 'orbitalis': ('orbitario', 'orbitaria'), 'orbitales': ('orbitario', 'orbitaria'), 'orbitofrontales': ('orbitofrontal', 'orbitofrontal'),
 'supratrochlearis': ('supratroclear', 'supratroclear'), 'supratrochleares': ('supratroclear', 'supratroclear'), 'masseterica': ('maseterino', 'maseterina'), 'pterygoideus': ('pterigoideo', 'pterigoidea'), 'pterygospinale': ('pterigoespinoso', 'pterigoespinosa'),
 'retromandibularis': ('retromandibular', 'retromandibular'), 'mandibularis': ('mandibular', 'mandibular'), 'temporomandibularis': ('temporomandibular', 'temporomandibular'), 'temporomandibulare': ('temporomandibular', 'temporomandibular'),
 'sphenomandibulare': ('esfenomandibular', 'esfenomandibular'), 'stylomandibulare': ('estilomandibular', 'estilomandibular'), 'sphenopalatinae': ('esfenopalatino', 'esfenopalatina'), 'zygomaticus': ('cigomático', 'cigomática'),
 'aponeurotica': ('aponeurótica', 'aponeurótica'), 'temporoparietalis': ('temporoparietal', 'temporoparietal'), 'auricularis': ('auricular', 'auricular'), 'auditiva': ('auditiva', 'auditiva'), 'auditus': ('auditivo', 'auditiva'),
 'cochlearis': ('coclear', 'coclear'), 'vestibularis': ('vestibular', 'vestibular'), 'vestibulares': ('vestibular', 'vestibular'), 'salivariae': ('salival', 'salival'), 'salivatorius': ('salival', 'salival'), 'sublingualis': ('sublingual', 'sublingual'),
 'submandibularis': ('submandibular', 'submandibular'), 'submandibulares': ('submandibular', 'submandibular'), 'lingualis': ('lingual', 'lingual'), 'alveolaris': ('alveolar', 'alveolar'), 'gingiva': ('encía', 'encía'),
 'genus': ('de la rodilla', 'de la rodilla'), 'geniculares': ('genicular', 'genicular'), 'geniculatum': ('geniculado', 'geniculada'), 'infrapatellare': ('infrarrotuliano', 'infrarrotuliana'), 'infrapatellaris': ('infrarrotuliano', 'infrarrotuliana'),
 'suprapatellaris': ('suprarrotuliano', 'suprarrotuliana'), 'prepatellaris': ('prerrotuliano', 'prerrotuliana'), 'patellare': ('rotuliano', 'rotuliana'), 'meniscopatellare': ('meniscorrotuliano', 'meniscorrotuliana'), 'popliteum': ('poplíteo', 'poplítea'),
 'poplitea': ('poplíteo', 'poplítea'), 'popliteofibulare': ('popliteoperoneo', 'popliteoperonea'), 'talocruralis': ('talocrural', 'talocrural'), 'intertarseae': ('intertarsiano', 'intertarsiana'), 'tarseae': ('tarsiano', 'tarsiana'), 'tarsea': ('tarsiano', 'tarsiana'),
 'metatarseae': ('metatarsiano', 'metatarsiana'), 'metatarsea': ('metatarsiano', 'metatarsiana'), 'metatarseum': ('metatarsiano', 'metatarsiana'), 'intermetatarseae': ('intermetatarsiano', 'intermetatarsiana'), 'metacarpea': ('metacarpiano', 'metacarpiana'),
 'metacarpeae': ('metacarpiano', 'metacarpiana'), 'metacarpeum': ('metacarpiano', 'metacarpiana'), 'intermetacarpeae': ('intermetacarpiano', 'intermetacarpiana'), 'carpeus': ('carpiano', 'carpiana'), 'carpeae': ('carpiano', 'carpiana'),
 'intercarpea': ('intercarpiano', 'intercarpiana'), 'intercarpeae': ('intercarpiano', 'intercarpiana'), 'carpometacarpea': ('carpometacarpiano', 'carpometacarpiana'), 'carpometacarpeae': ('carpometacarpiano', 'carpometacarpiana'),
 'radiocarpea': ('radiocarpiano', 'radiocarpiana'), 'radiocarpeum': ('radiocarpiano', 'radiocarpiana'), 'ulnocarpeum': ('cubitocarpiano', 'cubitocarpiana'), 'tarsometatarsea': ('tarsometatarsiano', 'tarsometatarsiana'),
 'tarsometatarseae': ('tarsometatarsiano', 'tarsometatarsiana'), 'cuneometatarsea': ('cuneometatarsiano', 'cuneometatarsiana'), 'metacarpophalangea': ('metacarpofalángico', 'metacarpofalángica'), 'metacarpophalangeae': ('metacarpofalángico', 'metacarpofalángica'),
 'metacarpophalnageae': ('metacarpofalángico', 'metacarpofalángica'), 'metatarsophalangea': ('metatarsofalángico', 'metatarsofalángica'), 'metatarsophalangeae': ('metatarsofalángico', 'metatarsofalángica'), 'interphalangea': ('interfalángico', 'interfalángica'),
 'interphalangeae': ('interfalángico', 'interfalángica'), 'interphalangealis': ('interfalángico', 'interfalángica'), 'humeroulnare': ('humerocubital', 'humerocubital'), 'radioulnare': ('radiocubital', 'radiocubital'), 'radioulnares': ('radiocubital', 'radiocubital'),
 'radioulnaris': ('radiocubital', 'radiocubital'), 'ulnolunatum': ('cubitosemilunar', 'cubitosemilunar'), 'ulnotriquetrum': ('cubitopiramidal', 'cubitopiramidal'), 'ulnocapitatum': ('cubitocapitado', 'cubitocapitada'), 'ulnopisiforme': ('cubitopisiforme', 'cubitopisiforme'),
 'tibiofibulare': ('tibioperoneo', 'tibioperonea'), 'tibiofibularis': ('tibioperoneo', 'tibioperonea'), 'talofibulare': ('peroneoastragalino', 'peroneoastragalina'), 'calcaneofibulare': ('peroneocalcáneo', 'peroneocalcánea'), 'talotibiale': ('tibioastragalino', 'tibioastragalina'),
 'calcaneotibiale': ('tibiocalcáneo', 'tibiocalcánea'), 'tibionaviculare': ('tibionavicular', 'tibionavicular'), 'talocalcaneum': ('astragalocalcáneo', 'astragalocalcánea'), 'talonaviculare': ('astragalonavicular', 'astragalonavicular'),
 'calcaneocuboideum': ('calcaneocuboideo', 'calcaneocuboidea'), 'calcaneonaviculare': ('calcaneonavicular', 'calcaneonavicular'), 'cuboideonaviculare': ('cuboideonavicular', 'cuboideonavicular'), 'cuneocuboideum': ('cuneocuboideo', 'cuneocuboidea'),
 'cuneonavicularia': ('cuneonavicular', 'cuneonavicular'), 'intercuneiformia': ('intercuneiforme', 'intercuneiforme'), 'sacroiliaca': ('sacroilíaco', 'sacroilíaca'), 'sacroiliacum': ('sacroilíaco', 'sacroilíaca'), 'sacrospinale': ('sacroespinoso', 'sacroespinosa'),
 'sacrotuberale': ('sacrotuberoso', 'sacrotuberosa'), 'iliolumbale': ('iliolumbar', 'iliolumbar'), 'iliolumbalis': ('iliolumbar', 'iliolumbar'), 'iliofemoralis': ('iliofemoral', 'iliofemoral'), 'ischiofemorale': ('isquiofemoral', 'isquiofemoral'),
 'pubofemorale': ('pubofemoral', 'pubofemoral'), 'pubica': ('púbico', 'púbica'), 'pubicum': ('púbico', 'púbica'), 'interpubicus': ('interpúbico', 'interpúbica'), 'iliotibialis': ('iliotibial', 'iliotibial'), 'glenohumerale': ('glenohumeral', 'glenohumeral'),
 'glenohumeralis': ('glenohumeral', 'glenohumeral'), 'glenohumerae': ('glenohumeral', 'glenohumeral'), 'coracohumerale': ('coracohumeral', 'coracohumeral'), 'coracoacromiale': ('coracoacromial', 'coracoacromial'), 'acromioclaviculare': ('acromioclavicular', 'acromioclavicular'),
 'acromioclavicularis': ('acromioclavicular', 'acromioclavicular'), 'sternoclaviculare': ('esternoclavicular', 'esternoclavicular'), 'sternoclavicularis': ('esternoclavicular', 'esternoclavicular'), 'costoclaviculare': ('costoclavicular', 'costoclavicular'),
 'interclaviculare': ('interclavicular', 'interclavicular'), 'costotransversaria': ('costotransversa', 'costotransversa'), 'costotransversarium': ('costotransverso', 'costotransversa'), 'costovertebrales': ('costovertebral', 'costovertebral'),
 'intertransversaria': ('intertransverso', 'intertransversa'), 'supraspinale': ('supraespinoso', 'supraespinosa'), 'intervertebralis': ('intervertebral', 'intervertebral'), 'longitudinale': ('longitudinal', 'longitudinal'), 'flava': ('amarillo', 'amarilla'),
 'lumbosacralis': ('lumbosacro', 'lumbosacra'), 'sacrococcygea': ('sacrococcígeo', 'sacrococcígea'), 'atlantooccipitalis': ('atlantooccipital', 'atlantooccipital'), 'cricoarytenoidea': ('cricoaritenoideo', 'cricoaritenoidea'), 'cricoarytenoideus': ('cricoaritenoideo', 'cricoaritenoidea'),
 'cricoarytendoideus': ('cricoaritenoideo', 'cricoaritenoidea'), 'cricothyreoideum': ('cricotiroideo', 'cricotiroidea'), 'thyreohyoideum': ('tirohioideo', 'tirohioidea'), 'thyreohyoidea': ('tirohioideo', 'tirohioidea'), 'thyreoepiglottica': ('tiroepiglótico', 'tiroepiglótica'),
 'aryepiglottica': ('ariepiglótico', 'ariepiglótica'), 'arytenoidea': ('aritenoideo', 'aritenoidea'), 'arytenoideus': ('aritenoideo', 'aritenoidea'), 'corniculata': ('corniculado', 'corniculada'), 'cricoidea': ('cricoides', 'cricoides'),
 'cricopharyngeum': ('cricofaríngeo', 'cricofaríngea'), 'stylohyoideum': ('estilohioideo', 'estilohioidea'), 'fibroelastica': ('fibroelástica', 'fibroelástica'), 'intraarticulare': ('intraarticular', 'intraarticular'), 'articularis': ('articular', 'articular'),
 'articulares': ('articular', 'articular'), 'articulareae': ('articular', 'articular'), 'articulariae': ('articular', 'articular'), 'synoviales': ('sinovial', 'sinovial'), 'glenoideum': ('glenoideo', 'glenoidea'), 'cartilagineae': ('cartilaginoso', 'cartilaginosa'),
 'collaterale': ('colateral', 'colateral'), 'collateralia': ('colateral', 'colateral'), 'collateralis': ('colateral', 'colateral'), 'meniscotibiale': ('meniscotibial', 'meniscotibial'), 'intersesamoideum': ('intersesamoideo', 'intersesamoidea'),
 'sesamoidea': ('sesamoideo', 'sesamoidea'), 'capitohamatum': ('capitoganchoso', 'capitoganchosa'), 'trapezoideocapitatum': ('trapezocapitado', 'trapezocapitada'), 'trapeziotrapezoideum': ('trapeciotrapezoideo', 'trapeciotrapezoidea'),
 'scaphotrapeziotrapezoideum': ('escafotrapeciotrapezoideo', 'escafotrapeciotrapezoidea'), 'scaphocapitatum': ('escafocapitado', 'escafocapitada'), 'scapholunatum': ('escafosemilunar', 'escafosemilunar'), 'scaphotriquetrum': ('escafopiramidal', 'escafopiramidal'),
 'lunotriquetrum': ('semilunopiramidal', 'semilunopiramidal'), 'triquetrohamatum': ('piramidoganchoso', 'piramidoganchosa'), 'triquetrocapitatum': ('piramidocapitado', 'piramidocapitada'), 'pisohamatum': ('pisoganchoso', 'pisoganchosa'),
 'pisometacarpeum': ('pisometacarpiano', 'pisometacarpiana'), 'pisotriquetrum': ('pisopiramidal', 'pisopiramidal'), 'radiocapitatum': ('radiocapitado', 'radiocapitada'), 'radioscaphocapitatum': ('radioescafocapitado', 'radioescafocapitada'),
 'intercornuale': ('intercornual', 'intercornual'), 'intercavernosus': ('intercavernoso', 'intercavernosa'), 'intercapitulares': ('intercapitular', 'intercapitular'), 'intermusculare': ('intermuscular', 'intermuscular'), 'intermusculares': ('intermuscular', 'intermuscular'),
 'interpectorales': ('interpectoral', 'interpectoral'), 'clavipectoralis': ('clavipectoral', 'clavipectoral'), 'endoabdominalis': ('endoabdominal', 'endoabdominal'), 'transversalis': ('transversal', 'transversal'), 'thoracolumbalis': ('toracolumbar', 'toracolumbar'),
 'thoracolumbaris': ('toracolumbar', 'toracolumbar'), 'nuchae': ('de la nuca', 'de la nuca'), 'spinae': ('de la columna', 'de la columna'), 'transversospinales': ('transversoespinoso', 'transversoespinosa'), 'spinotransversales': ('espinotransverso', 'espinotransversa'),
 'epaxiales': ('epiaxial', 'epiaxial'), 'hypaxiales': ('hipoaxial', 'hipoaxial'), 'scapulohumerales': ('escapulohumeral', 'escapulohumeral'), 'thoracoacromialis': ('toracoacromial', 'toracoacromial'), 'thoracodorsalis': ('toracodorsal', 'toracodorsal'),
 'costocervicalis': ('costocervical', 'costocervical'), 'thyreocervicalis': ('tirocervical', 'tirocervical'), 'brachiocephalicus': ('braquiocefálico', 'braquiocefálica'), 'brachiocephalica': ('braquiocefálico', 'braquiocefálica'), 'brachiocephalici': ('braquiocefálico', 'braquiocefálica'),
 'subclavia': ('subclavio', 'subclavia'), 'axillaris': ('axilar', 'axilar'), 'axillares': ('axilar', 'axilar'), 'cubitales': ('cubital', 'cubital'), 'bicipitis': ('del bíceps', 'del bíceps'), 'pericallosa': ('pericallosa', 'pericallosa'), 'callosomarginalis': ('callosomarginal', 'callosomarginal'),
 'callosomarginal': ('callosomarginal', 'callosomarginal'), 'calcarinus': ('calcarino', 'calcarina'), 'parietooccipitalis': ('parietooccipital', 'parietooccipital'), 'paritooccipitale': ('parietooccipital', 'parietooccipital'), 'occipitotemporalis': ('occipitotemporal', 'occipitotemporal'),
 'intraparietalis': ('intraparietal', 'intraparietal'), 'subparietalis': ('subparietal', 'subparietal'), 'supramarginalis': ('supramarginal', 'supramarginal'), 'paracentralis': ('paracentral', 'paracentral'), 'precentralis': ('precentral', 'precentral'),
 'postcentralis': ('poscentral', 'poscentral'), 'opercularis': ('opercular', 'opercular'), 'insulares': ('insular', 'insular'), 'interpeduncularis': ('interpeduncular', 'interpeduncular'), 'cerebellaris': ('cerebeloso', 'cerebelosa'), 'reticularis': ('reticular', 'reticular'),
 'corticospinalis': ('corticoespinal', 'corticoespinal'), 'rubrospinalis': ('rubroespinal', 'rubroespinal'), 'reticulospinalis': ('reticuloespinal', 'reticuloespinal'), 'tectospinalis': ('tectoespinal', 'tectoespinal'), 'vestibulospinalis': ('vestibuloespinal', 'vestibuloespinal'),
 'spinothalamicus': ('espinotalámico', 'espinotalámica'), 'spinocerebellaris': ('espinocerebeloso', 'espinocerebelosa'), 'spinotectalis': ('espinotectal', 'espinotectal'), 'intermediolateralis': ('intermediolateral', 'intermediolateral'), 'intermediomedialis': ('intermediomedial', 'intermediomedial'),
 'medullaris': ('medular', 'medular'), 'amygdaloideum': ('amigdalino', 'amigdalina'), 'caudatus': ('caudado', 'caudada'), 'pinealis': ('pineal', 'pineal'), 'zonulares': ('zonular', 'zonular'), 'ciliares': ('ciliar', 'ciliar'), 'commissurales': ('comisural', 'comisural'),
 'interventricularis': ('interventricular', 'interventricular'), 'atrioventricularis': ('auriculoventricular', 'auriculoventricular'), 'septalis': ('septal', 'septal'), 'septales': ('septal', 'septal'), 'papillaris': ('papilar', 'papilar'), 'valvularis': ('valvular', 'valvular'),
 'cardiacae': ('cardíaco', 'cardíaca'), 'marginalis': ('marginal', 'marginal'), 'diaphragmatica': ('diafragmático', 'diafragmática'), 'bifurcatio': ('bifurcación', 'bifurcación'), 'intercostalis': ('intercostal', 'intercostal'), 'parasternales': ('paraesternal', 'paraesternal'),
 'apicales': ('apical', 'apical'), 'apicalis': ('apical', 'apical'), 'apicoposterior': ('apicoposterior', 'apicoposterior'), 'apicopost': ('apicoposterior', 'apicoposterior'), 'basalis': ('basal', 'basal'), 'lingularis': ('lingular', 'lingular'), 'lobaris': ('lobar', 'lobar'),
 'segmentalis': ('segmentario', 'segmentaria'), 'interlobares': ('interlobular', 'interlobular'), 'anteromed': ('anteromedial', 'anteromedial'), 'intervent': ('interventricular', 'interventricular'), 'vent': ('ventricular', 'ventricular'), 'rete': ('red', 'red'),
 'pudendalis': ('pudendo', 'pudenda'), 'pudendales': ('pudendo', 'pudenda'), 'obturatoria': ('obturatriz', 'obturatriz'), 'obturatorius': ('obturador', 'obturadora'), 'obturatorii': ('obturador', 'obturadora'), 'pelvica': ('pélvico', 'pélvica'), 'pelvici': ('pélvico', 'pélvica'),
 'testicularis': ('testicular', 'testicular'), 'seminalis': ('seminal', 'seminal'), 'ejaculatorius': ('eyaculador', 'eyaculadora'), 'genitalis': ('genital', 'genital'), 'vesicales': ('vesical', 'vesical'), 'paravesicales': ('paravesical', 'paravesical'),
 'prevesicales': ('prevesical', 'prevesical'), 'postvesicales': ('posvesical', 'posvesical'), 'pararectales': ('pararrectal', 'pararrectal'), 'anorectalis': ('anorrectal', 'anorrectal'), 'puboanalis': ('puboanal', 'puboanal'), 'peritoneales': ('peritoneal', 'peritoneal'),
 'abdominopelvica': ('abdominopélvico', 'abdominopélvica'), 'abdominalis': ('abdominal', 'abdominal'), 'abd': ('abdominal', 'abdominal'), 'inguinale': ('inguinal', 'inguinal'), 'inguinales': ('inguinal', 'inguinal'), 'inguinalis': ('inguinal', 'inguinal'),
 'lacunaris': ('lacunar', 'lacunar'), 'suspensorium': ('suspensorio', 'suspensoria'), 'fundiforme': ('fundiforme', 'fundiforme'), 'supraclaviculares': ('supraclavicular', 'supraclavicular'), 'supraclavicularis': ('supraclavicular', 'supraclavicular'),
 'infraclaviculares': ('infraclavicular', 'infraclavicular'), 'infraclavicularis': ('infraclavicular', 'infraclavicular'), 'infraauriculares': ('infraauricular', 'infraauricular'), 'preauriculares': ('preauricular', 'preauricular'), 'suboccipitales': ('suboccipital', 'suboccipital'),
 'intraglandulares': ('intraglandular', 'intraglandular'), 'prevertebrales': ('prevertebral', 'prevertebral'), 'superolaterales': ('superolateral', 'superolateral'), 'superomediales': ('superomedial', 'superomedial'), 'subscapulares': ('subescapular', 'subescapular'),
 'brachiales': ('braquial', 'braquial'), 'humerales': ('humeral', 'humeral'), 'humerale': ('humeral', 'humeral'), 'appendiculares': ('apendicular', 'apendicular'), 'appendicularis': ('apendicular', 'apendicular'), 'craniales': ('craneal', 'craneal'), 'cranialis': ('craneal', 'craneal'),
 'caudales': ('caudal', 'caudal'), 'extracranialia': ('extracraneal', 'extracraneal'), 'faciales': ('facial', 'facial'), 'sagittalis': ('sagital', 'sagital'), 'striatum': ('estriado', 'estriada'), 'distali': ('distal', 'distal'), 'inferiori': ('inferior', 'inferior'),
 'superiori': ('superior', 'superior'), 'superficial': ('superficial', 'superficial'), 'lateral': ('lateral', 'lateral'), 'medial': ('medial', 'medial'), 'muscle': ('músculo', 'músculo'), 'musc': ('músculo', 'músculo'), 'part': ('parte', 'parte'),
 'internaecus': ('interno', 'interna'), 'dorsalia': ('dorsal', 'dorsal'), 'palmaria': ('palmar', 'palmar'), 'plantaria': ('plantar', 'plantar'), 'plantarium': ('plantar', 'plantar'), 'flexorium': ('de los flexores', 'de los flexores'),
 'extensorium': ('de los extensores', 'de los extensores'), 'sinuum': ('de los senos', 'de los senos'), 'columnar': ('columnar', 'columnar'), 'fibrosae': ('fibroso', 'fibrosa'), 'membri': ('del miembro', 'del miembro'), 'BI': ('BI', 'BI'),
}
CODE = re.compile(r'^([IVX]+|[CTLS]\d+(-[CTLS]?\d+)?|B[IVX]+|bvi|[MSCTLV])$')

def strip_acc(s): return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn')
VOW = 'aeiou'
def add_acc(w, idx):
    ac = {'a': 'á', 'e': 'é', 'i': 'í', 'o': 'ó', 'u': 'ú'}
    return w[:idx] + ac[w[idx]] + w[idx + 1:]
def antepenult(w):
    # índice de la vocal de la antepenúltima sílaba (aprox.: grupos vocálicos como una sílaba)
    groups = [m.start() for m in re.finditer(r'[aeiou]+', w)]
    if len(groups) < 3: return None
    g = groups[-3]; seg = re.match(r'[aeiou]+', w[g:]).group(0)
    # en diptongo con vocal fuerte, la tilde va en la fuerte
    k = next((i for i, c in enumerate(seg) if c in 'aeo'), 0)
    return g + k

def translit(w):
    """Transliteración de adjetivos/sustantivos latinos regulares → (masc, fem)."""
    o = w.lower()
    rep = [('ae', 'e'), ('oe', 'e'), ('ph', 'f'), ('th', 't'), ('rh', 'r'), ('y', 'i'), ('k', 'c'), ('ss', 's'), ('pp', 'p'), ('tt', 't'), ('mm', 'm'), ('qu', 'cu')]
    for a, b in rep: o = o.replace(a, b)
    o = re.sub(r'ch(?=[ei])', 'qu', o); o = o.replace('ch', 'c')
    o = re.sub(r'^s(?=[ctpfmnlq])', 'es', o)
    o = re.sub(r'z(?=[ei])', 'c', o)
    o = o.replace('tiro', 'tiro')
    # terminaciones
    for lat, m, f in [('ialis', 'ial', 'ial'), ('alis', 'al', 'al'), ('ales', 'al', 'al'), ('aris', 'ar', 'ar'), ('ares', 'ar', 'ar'), ('ilis', 'il', 'il'), ('iles', 'il', 'il'),
                      ('icus', 'ico', 'ica'), ('ica', 'ico', 'ica'), ('icum', 'ico', 'ica'), ('ici', 'ico', 'ica'), ('icae', 'ico', 'ica'), ('iceus', 'iceo', 'icea'),
                      ('eus', 'eo', 'ea'), ('ea', 'eo', 'ea'), ('eum', 'eo', 'ea'), ('ei', 'eo', 'ea'), ('eae', 'eo', 'ea'),
                      ('ius', 'io', 'ia'), ('ia', 'io', 'ia'), ('ium', 'io', 'ia'), ('ii', 'io', 'ia'),
                      ('osus', 'oso', 'osa'), ('osa', 'oso', 'osa'), ('osum', 'oso', 'osa'), ('osi', 'oso', 'osa'),
                      ('atus', 'ado', 'ada'), ('ata', 'ado', 'ada'), ('atum', 'ado', 'ada'), ('ati', 'ado', 'ada'),
                      ('inus', 'ino', 'ina'), ('ina', 'ino', 'ina'), ('inum', 'ino', 'ina'), ('ini', 'ino', 'ina'), ('inae', 'ino', 'ina'),
                      ('ior', 'ior', 'ior'), ('iores', 'ior', 'ior'), ('ioris', 'ior', 'ior'), ('ius', 'io', 'ia'),
                      ('ens', 'ente', 'ente'), ('ans', 'ante', 'ante'), ('entes', 'ente', 'ente'), ('antes', 'ante', 'ante'),
                      ('is', 'e', 'e'), ('e', 'e', 'e'), ('us', 'o', 'a'), ('um', 'o', 'a'), ('a', 'o', 'a'), ('i', 'o', 'a'), ('ae', 'o', 'a'), ('es', 'e', 'e')]:
        if o.endswith(lat) and len(o) > len(lat) + 2:
            stem = o[: -len(lat)]; m_, f_ = stem + m, stem + f
            if m.startswith('ic') or (m == 'eo' and not stem.endswith('oid')):
                i = antepenult(m_)
                if i is not None: m_ = add_acc(m_, i); f_ = add_acc(f_, i)
            return m_, f_
    return o, o

def plural(w):
    if not w or w.startswith('de ') or w.startswith('del '): return w
    parts = w.split(' ')
    last = parts[0]
    def pl(x):
        if x.endswith('s') and x[-2:] not in ('ís',): return x
        if x[-1] in 'aeiouáéó': return x + 's'
        if x.endswith('z'): return x[:-1] + 'ces'
        x2 = strip_acc(x) if x[-2:] in ('ón', 'án', 'én', 'ín', 'ún', 'ás', 'és') else x
        if x.endswith('ún'): x2 = x[:-2] + 'un'
        return x2 + 'es'
    parts[0] = pl(last)
    return ' '.join(parts)

MISSING = set()
def translate(la):
    toks = re.findall(r"[A-Za-zÀ-ÿ']+|\d+|[^\sA-Za-zÀ-ÿ\d]+", la)
    out = []; g, pl = 'm', 0; first = True
    for t in toks:
        lw = t.lower()
        if not re.match(r"[A-Za-zÀ-ÿ]", t) or CODE.match(t):
            out.append(t); continue
        if first and lw in N:
            es, g, pl = N[lw]; out.append(es); first = False; continue
        first = False
        if lw in G:
            es, g2, pl2 = G[lw]; out.append(es)
            if es.startswith('de') or es.startswith('del'): g, pl = g2, pl2
            continue
        if lw in N and lw not in A:
            es, g, pl = N[lw]; out.append(es); continue
        if lw in A: m, f = A[lw]
        else:
            m, f = translit(t); MISSING.add(lw)
        w = f if g == 'f' else m
        if pl and not re.match(r'(de|del) ', w): w = ' '.join(plural(x) if i == 0 else x for i, x in enumerate(w.split(' ', 1)))
        out.append(w)
    s = ' '.join(out)
    s = re.sub(r'\s+([),])', r'\1', s); s = re.sub(r'\(\s+', '(', s)
    s = re.sub(r'\bde el\b', 'del', s)
    s = s.replace('(I)', '(I)').strip()
    return s[0].upper() + s[1:] if s else s

# ---------------------------------------------------------------- ampliaciones (revisión de la primera pasada)
_adj = lambda m, f=None: (m, f or m)
A.update({
 'acromialis': _adj('acromial'), 'alaris': _adj('alar'), 'angularis': _adj('angular'), 'basilaris': _adj('basilar'), 'calcanea': ('calcáneo', 'calcánea'),
 'centrales': _adj('central'), 'centralis': _adj('central'), 'cervicales': _adj('cervical'), 'cervicalis': _adj('cervical'), 'circularis': _adj('circular'),
 'circumflexa': ('circunflejo', 'circunfleja'), 'circumflexae': ('circunflejo', 'circunfleja'), 'circumflexus': ('circunflejo', 'circunfleja'), 'clavicularis': _adj('clavicular'), 'costales': _adj('costal'),
 'digitales': _adj('digital'), 'distalis': _adj('distal'), 'dorsale': _adj('dorsal'), 'dorsales': _adj('dorsal'), 'dorsalis': _adj('dorsal'), 'ethmoidea': _adj('etmoidal'),
 'ethmoideae': _adj('etmoidal'), 'ethmoidei': _adj('etmoidal'), 'frontales': _adj('frontal'), 'frontalis': _adj('frontal'), 'gastroduodenalis': _adj('gastroduodenal'),
 'inferolateralis': _adj('inferolateral'), 'intermedia': ('intermedio', 'intermedia'), 'intermedii': ('intermedio', 'intermedia'), 'intermedium': ('intermedio', 'intermedia'),
 'intermedius': ('intermedio', 'intermedia'), 'intertubercularis': _adj('intertubercular'), 'laterale': _adj('lateral'), 'laterales': _adj('lateral'), 'lateralis': _adj('lateral'),
 'lumbales': _adj('lumbar'), 'lumbalis': _adj('lumbar'), 'maxillares': _adj('maxilar'), 'maxillaris': _adj('maxilar'), 'media': ('medio', 'media'), 'mediae': ('medio', 'media'),
 'mediale': _adj('medial'), 'mediales': _adj('medial'), 'medialis': _adj('medial'), 'medii': ('medio', 'media'), 'medium': ('medio', 'media'), 'mesenteries': ('mesentérico', 'mesentérica'),
 'musculares': _adj('muscular'), 'muscularis': _adj('muscular'), 'occipitales': _adj('occipital'), 'occipitalis': _adj('occipital'), 'palatina': ('palatino', 'palatina'), 'palatinae': ('palatino', 'palatina'),
 'palmares': _adj('palmar'), 'palmaris': _adj('palmar'), 'pancreaticoduodenales': _adj('pancreaticoduodenal'), 'pancreaticoduodenalis': _adj('pancreaticoduodenal'), 'parietalis': _adj('parietal'),
 'pectorales': _adj('pectoral'), 'pectoralis': _adj('pectoral'), 'petrosus': ('petroso', 'petrosa'), 'plantares': _adj('plantar'), 'plantaris': _adj('plantar'),
 'posterolateralis': _adj('posterolateral'), 'proximalis': _adj('proximal'), 'radiale': _adj('radial'), 'radiales': _adj('radial'), 'sacrales': _adj('sacro', 'sacra'), 'sacralis': _adj('sacro', 'sacra'),
 'scapularis': _adj('escapular'), 'sphenoidei': _adj('esfenoidal'), 'sphenoidalis': _adj('esfenoidal'), 'spinale': _adj('espinal'), 'spinales': _adj('espinal'), 'spinalis': _adj('espinal'),
 'sternocostalis': _adj('esternocostal'), 'subacromialis': _adj('subacromial'), 'superficiale': _adj('superficial'), 'superficiales': _adj('superficial'), 'superficialis': _adj('superficial'),
 'suprascapularis': _adj('supraescapular'), 'sympathicus': ('simpático', 'simpática'), 'temporales': _adj('temporal'), 'tibiales': _adj('tibial'), 'vertebralis': _adj('vertebral'),
 'xiphoideus': _adj('xifoides'), 'poplitei': ('poplíteo', 'poplítea'), 'lymphoidei': ('', ''), 'lymphoideus': ('', ''), 'iymphoidei': ('', ''),
 'cerebri': ('cerebral', 'cerebral'), 'cerebelli': ('cerebeloso', 'cerebelosa'), 'pulposus': ('pulposo', 'pulposa'), 'equina': ('de caballo', 'de caballo'), 'oblongata': ('oblongada', 'oblongada'),
 'lata': ('ancho', 'ancha'), 'pallidus': ('pálido', 'pálida'), 'proprius': ('propio', 'propia'), 'pellucidum': ('pelúcido', 'pelúcida'), 'terminalis': _adj('terminal'), 'deferens': _adj('deferente'),
})
for w in ['anterior', 'anteriores', 'anterioris', 'anterius', 'posterior', 'posteriores', 'posterioris', 'posterius', 'superior', 'superiores', 'superioris', 'superius', 'inferior', 'inferiores', 'inferioris', 'inferius', 'exterior', 'interior']:
    A[w] = _adj(re.sub(r'(es|is|us)$', '', w) if not w.endswith('ior') else w)
for w, b in [('anterior', 'anterior'), ('posterior', 'posterior'), ('superior', 'superior'), ('inferior', 'inferior')]:
    for suf in ['', 'es', 'is']: A[b + suf] = _adj(b)
    A[b[:-2] + 'us'] = _adj(b)
A['et'] = ('y', 'y'); A['ilium'] = ('ilíaco', 'ilíaca'); A['sept'] = ('septal', 'septal'); A['art'] = ('arteria', 'arteria'); A['med'] = ('medial', 'medial')
N.update({'pelvis': ('pelvis', 'f', 0), 'stoma': ('boca', 'f', 0), 'tarsus': ('tarso', 'm', 0), 'nucleus': ('núcleo', 'm', 0), 'scala': ('rampa', 'f', 0), 'ganglia': ('ganglios', 'm', 1),
          'thymus': ('timo', 'm', 0), 'mesocolon': ('mesocolon', 'm', 0), 'pleura': ('pleura', 'f', 0), 'iris': ('iris', 'm', 0), 'septum': ('tabique', 'm', 0), 'stria': ('estría', 'f', 0)})
G.update({'alae': ('del ala', 'f', 0), 'septi': ('del tabique', 'm', 0), 'cerebri': ('del cerebro', 'm', 0)})
for k in ['poplitei']: G.pop(k, None)
FULL = {'Musculus plantaris': 'Músculo plantar delgado', 'Musculus rectus femoris': 'Músculo recto femoral (recto anterior del muslo)', 'Musculus latissimus dorsi': 'Músculo dorsal ancho',
        'Musculus tensor fasciae latae': 'Músculo tensor de la fascia lata', 'Tensor fasciae latae': 'Músculo tensor de la fascia lata', 'Cauda equina': 'Cola de caballo', 'Fascia lata': 'Fascia lata',
        'Platysma': 'Músculo platisma (cutáneo del cuello)', 'Bucinator': 'Músculo buccinador', 'Rotatores': 'Músculos rotadores', 'Supinator': 'Músculo supinador', 'Corpus callosum': 'Cuerpo calloso',
        'Falx cerebri': 'Hoz del cerebro', 'Tentorium cerebelli': 'Tienda del cerebelo', 'Chorda tympani': 'Cuerda del tímpano', 'Lens': 'Cristalino', 'Iris': 'Iris', 'Pons': 'Puente (protuberancia)',
        'Ductus deferens': 'Conducto deferente', 'Glans penis': 'Glande del pene', 'Ligamenta flava': 'Ligamentos amarillos', 'Linea alba': 'Línea alba', 'Zona orbicularis': 'Zona orbicular'}

def polish(s):
    s = re.sub(r'\s+\.(?=\s|$)', '', s); s = re.sub(r'(\w)\.(?=\s)', r'\1', s)
    s = re.sub(r'^Hueso del (metatarso|metacarpo) (primero|segundo|tercero|cuarto|quinto)', lambda m: 'Hueso ' + m.group(2) + ' del ' + m.group(1), s)
    s = re.sub(r'\b(del músculo|de los músculos) (?:del|de la|de los) ', r'\1 ', s)
    s = re.sub(r'\b(\w+)( \1\b)+', r'\1', s)
    s = re.sub(r'^Hueso (primero|segundo|tercero|cuarto|quinto) del (metatarso|metacarpo)', lambda m: m.group(1).capitalize() + ' hueso ' + ('metatarsiano' if m.group(2) == 'metatarso' else 'metacarpiano'), s)
    s = re.sub(r'(extensor|flexor)( largo| corto)? del carpo (radial|cubital \(ulnar\))', r'\1 \3\2 del carpo', s)
    s = re.sub(r'cutáneo (del antebrazo|del brazo|del muslo|de la pierna|de la pantorrilla) (medial|lateral|posterior|anterior)', r'cutáneo \2 \1', s)
    s = re.sub(r'\bcabeza del muslo\b', 'cabeza del fémur', s); s = re.sub(r'\bcuello del muslo\b', 'cuello del fémur', s)
    s = re.sub(r'^\((.*)\)$', r'\1', s.strip())
    s = re.sub(r'\s{2,}', ' ', s).strip()
    return s

_translate0 = translate
def translate(la):
    la = la.strip(); la = re.sub(r'^\((.*)\)$', r'\1', la)
    if la in FULL: return FULL[la]
    la = re.sub(r'([CTLS])\s?(\d+)\s?-\s?([CTLS]?)\s?(\d+)', r'\1\2-\3\4', la)
    toks = re.findall(r"[CTLS]\d+(?:-[CTLS]?\d+)?|B[IVX]+|[A-Za-zÀ-ÿ']+|\d+|[^\sA-Za-zÀ-ÿ\d]+", la)
    out = []; g, pl = 'm', 0; first = True; hg = hpl = None; hi = None; gen = False
    for t in toks:
        lw = t.lower()
        if lw.endswith('que') and lw[:-3] in G: out.append('y ' + G[lw[:-3]][0]); continue
        if not re.match(r"[A-Za-zÀ-ÿ]", t) or CODE.match(t) or re.match(r'[CTLS]\d', t):
            out.append(t); continue
        if first and lw in N:
            es, g, pl = N[lw]; out.append(es); first = False; hg, hpl = g, pl; hi = len(out); gen = False; continue
        first = False
        if lw in G and lw not in A:
            es, g2, pl2 = G[lw]; out.append(es); gen = True
            if re.match(r'(de|del) ', es): g, pl = g2, pl2
            continue
        if lw in N and lw not in A:
            es, g, pl = N[lw]; out.append(es)
            if hi is not None and not gen: hi = len(out)
            continue
        back = False
        if lw in A:
            m, f = A[lw]
            if hg is not None and gen and ((pl and not hpl and not re.search(r'(es|ae|orum|arum|ium|ia|i)$', lw)) or (re.search(r'us$', lw) and hg == 'm' and not hpl)): g, pl = hg, hpl; back = True
        elif lw in G: es, g2, pl2 = G[lw]; out.append(es); g, pl = g2, pl2; continue
        else: m, f = translit(t); MISSING.add(lw)
        w = f if g == 'f' else m
        if not w: continue
        if pl and not re.match(r'(de|del) ', w): w = ' '.join(plural(x) if i == 0 else x for i, x in enumerate(w.split(' ', 1)))
        if back and hi is not None: out.insert(hi, w); hi += 1
        else:
            out.append(w)
            if hi is not None and not gen: hi = len(out)
    s = ' '.join(out)
    s = re.sub(r'\s+([),.])', r'\1', s); s = re.sub(r'\(\s+', '(', s); s = re.sub(r'\bde el\b', 'del', s)
    s = polish(s)
    return s[0].upper() + s[1:] if s else s

def known(text):
    toks = [t.lower() for t in re.findall(r"[A-Za-z]+", text)]
    return toks and all(t in N or t in G or t in A or CODE.match(t.upper()) for t in toks)

# formas que empiezan por «de/del» guardadas como adjetivo: tratarlas como genitivos
for _k, _v in list(A.items()):
    if re.match(r'(de|del) ', _v[0]):
        _g = 'f' if _v[0].startswith('de la') or _v[0].startswith('de las') else 'm'; _p = 1 if re.match(r'de (los|las) ', _v[0]) else 0
        G.setdefault(_k, (_v[0], _g, _p)); del A[_k]
