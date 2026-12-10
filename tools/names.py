# Genera nombres en español y latín para las ~1650 piezas detalladas de BodyParts3D.
# Español: plantillas propias para huesos, dientes, cartílagos y discos; para el resto, traducción
# portugués→español (palabra a palabra con diccionario médico + reglas ortográficas y de concordancia).
# Latín: Terminologia Anatomica para huesos, dientes, cartílagos, discos y músculos con nombre latino.
import json, re, sys
SCR = '/tmp/claude-0/-home-user/917cfe12-61c9-5eb8-ab3f-c2749934e9bb/scratchpad'
parts = json.load(open(SCR + '/allparts.json'))

ORD = {'first': 1, 'second': 2, 'third': 3, 'fourth': 4, 'fifth': 5, 'sixth': 6, 'seventh': 7, 'eighth': 8, 'ninth': 9, 'tenth': 10, 'eleventh': 11, 'twelfth': 12}
ES_ORD_M = ['', 'primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo', 'undécimo', 'duodécimo']
ES_ORD_F = ['', 'primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava', 'novena', 'décima', 'undécima', 'duodécima']
ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
LA_SIDE = {'m': ('dexter', 'sinister'), 'f': ('dextra', 'sinistra'), 'n': ('dextrum', 'sinistrum')}

def side_of(label):
    l = label.lower()
    if re.search(r'\bleft\b', l): return 'l'
    if re.search(r'\bright\b', l): return 'r'
    return None
def es_side(g, s):
    if not s: return ''
    return ' ' + ({'m': 'derecho', 'f': 'derecha'}[g] if s == 'r' else {'m': 'izquierdo', 'f': 'izquierda'}[g])
def la_side(g, s):
    if not s: return ''
    return ' ' + LA_SIDE[g][0 if s == 'r' else 1]
def base_en(label): return re.sub(r'\s+', ' ', re.sub(r'\b(left|right)\b', '', label, flags=re.I)).strip()

DIG_HAND = {'thumb': ('pulgar', 'pollicis'), 'index finger': ('dedo índice', 'digiti II manus'), 'middle finger': ('dedo medio', 'digiti III manus'), 'ring finger': ('dedo anular', 'digiti IV manus'), 'little finger': ('dedo meñique', 'digiti V manus')}
DIG_FOOT = {'big toe': ('dedo gordo del pie (hallux)', 'hallucis'), 'second toe': ('segundo dedo del pie', 'digiti II pedis'), 'third toe': ('tercer dedo del pie', 'digiti III pedis'), 'fourth toe': ('cuarto dedo del pie', 'digiti IV pedis'), 'little toe': ('quinto dedo del pie', 'digiti V pedis')}
BONES = {  # base en -> (es, género es, latín, género latín)
    'atlas': ('Atlas (C1)', 'm', 'Atlas', None), 'axis': ('Axis (C2)', 'm', 'Axis', None), 'body of sternum': ('Cuerpo del esternón', 'm', 'Corpus sterni', None),
    'ethmoid': ('Hueso etmoides', 'm', 'Os ethmoidale', None), 'frontal bone': ('Hueso frontal', 'm', 'Os frontale', None), 'hyoid bone': ('Hueso hioides', 'm', 'Os hyoideum', None),
    'mandible': ('Mandíbula', 'f', 'Mandibula', None), 'manubrium': ('Manubrio del esternón', 'm', 'Manubrium sterni', None), 'navicular bone of foot': ('Navicular (escafoides del pie)', 'm', 'Os naviculare', 'n'),
    'occipital bone': ('Hueso occipital', 'm', 'Os occipitale', None), 'sacrum': ('Sacro', 'm', 'Os sacrum', None), 'sesamoid bone of foot': ('Hueso sesamoideo del pie', 'm', 'Os sesamoideum pedis', 'n'),
    'sphenoid bone': ('Hueso esfenoides', 'm', 'Os sphenoidale', None), 'vomer': ('Vómer', 'm', 'Vomer', None), 'xiphoid process': ('Apófisis xifoides', 'f', 'Processus xiphoideus', None),
    'calcaneus': ('Calcáneo', 'm', 'Calcaneus', 'm'), 'capitate': ('Hueso grande (capitado)', 'm', 'Os capitatum', 'n'), 'clavicle': ('Clavícula', 'f', 'Clavicula', 'f'), 'cuboid bone': ('Cuboides', 'm', 'Os cuboideum', 'n'),
    'femur': ('Fémur', 'm', 'Femur', 'n'), 'fibula': ('Peroné (fíbula)', 'm', 'Fibula', 'f'), 'hamate': ('Ganchoso', 'm', 'Os hamatum', 'n'), 'hip bone': ('Hueso coxal (ilion, isquion y pubis)', 'm', 'Os coxae', 'n'),
    'humerus': ('Húmero', 'm', 'Humerus', 'm'), 'inferior nasal concha': ('Cornete nasal inferior', 'm', 'Concha nasalis inferior', 'f'), 'intermediate cuneiform bone': ('Cuneiforme intermedio', 'm', 'Os cuneiforme intermedium', 'n'),
    'lacrimal bone': ('Hueso lagrimal', 'm', 'Os lacrimale', 'n'), 'lateral cuneiform bone': ('Cuneiforme lateral', 'm', 'Os cuneiforme laterale', 'n'), 'lunate': ('Semilunar', 'm', 'Os lunatum', 'n'),
    'maxilla': ('Maxilar', 'm', 'Maxilla', 'f'), 'medial cuneiform bone': ('Cuneiforme medial', 'm', 'Os cuneiforme mediale', 'n'), 'nasal bone': ('Hueso nasal', 'm', 'Os nasale', 'n'),
    'palatine bone': ('Hueso palatino', 'm', 'Os palatinum', 'n'), 'parietal bone': ('Hueso parietal', 'm', 'Os parietale', 'n'), 'patella': ('Rótula', 'f', 'Patella', 'f'), 'pisiform': ('Pisiforme', 'm', 'Os pisiforme', 'n'),
    'radius': ('Radio', 'm', 'Radius', 'm'), 'scaphoid': ('Escafoides', 'm', 'Os scaphoideum', 'n'), 'scapula': ('Escápula (omóplato)', 'f', 'Scapula', 'f'), 'talus': ('Astrágalo (talus)', 'm', 'Talus', 'm'),
    'temporal bone': ('Hueso temporal', 'm', 'Os temporale', 'n'), 'tibia': ('Tibia', 'f', 'Tibia', 'f'), 'trapezium': ('Trapecio (hueso)', 'm', 'Os trapezium', 'n'), 'trapezoid': ('Trapezoide', 'm', 'Os trapezoideum', 'n'),
    'triquetral': ('Piramidal', 'm', 'Os triquetrum', 'n'), 'ulna': ('Cúbito (ulna)', 'm', 'Ulna', 'f'), 'zygomatic bone': ('Hueso cigomático (malar)', 'm', 'Os zygomaticum', 'n'),
}
VERT = {'cervical': ('cervical', 'cervicalis', 'C'), 'thoracic': ('torácica', 'thoracica', 'T'), 'lumbar': ('lumbar', 'lumbalis', 'L')}
TOOTH_POS = {'central incisor': (1, 'Incisivo central', 'Dens incisivus medialis'), 'lateral incisor': (2, 'Incisivo lateral', 'Dens incisivus lateralis'), 'canine': (3, 'Canino', 'Dens caninus'),
             'first premolar': (4, 'Primer premolar', 'Dens praemolaris primus'), 'second premolar': (5, 'Segundo premolar', 'Dens praemolaris secundus'), 'first molar': (6, 'Primer molar', 'Dens molaris primus'), 'second molar': (7, 'Segundo molar', 'Dens molaris secundus')}

def special(it):
    """Nombre es/la/extra para huesos, dientes, cartílagos y discos."""
    lab = it['label']; b = base_en(lab); bl = b.lower(); s = side_of(lab); k = it['kind']
    if k == 'tooth':
        jaw = 'superior' if 'upper' in bl else 'inferior'; t = bl.replace('upper ', '').replace('lower ', '').replace('secondary ', '').replace(' tooth', '').strip()
        n, es, la = TOOTH_POS[t]
        q = (1 if s == 'r' else 2) if jaw == 'superior' else (4 if s == 'r' else 3)
        return f'{es} {jaw}{es_side("m", s)} (pieza {q}{n})', f'{la} {"superior" if jaw == "superior" else "inferior"}{la_side("m", s)}', {'fdi': q * 10 + n, 'pos': n, 'jaw': jaw}
    if k == 'cartilage':
        m = re.match(r'(\w+) costal cartilage', bl); n = ORD[m.group(1)]
        return f'Cartílago costal {ROM[n]}{es_side("m", s)}', f'Cartilago costalis {ROM[n]}{la_side("f", s)}', {'n': n}
    if k == 'disk':
        m = re.match(r'intervertebral disk of (\w+) (cervical|thoracic|lumbar) vertebra', bl)
        if 'axis' in bl: lvl = 'C2–C3'
        elif m:
            n = ORD[m.group(1)]; L = VERT[m.group(2)][2]; nxt = {'C': 7, 'T': 12, 'L': 5}[L]
            lvl = f'{L}{n}–' + (f'{L}{n + 1}' if n < nxt else {'C': 'T1', 'T': 'L1', 'L': 'S1'}[L])
        else: lvl = re.search(r'([CTL]\d+.\w+)', it['pt']).group(1) if re.search(r'([CTL]\d+.\w+)', it['pt']) else ''
        return f'Disco intervertebral {lvl}'.strip(), f'Discus intervertebralis {lvl}'.strip(), {'lvl': lvl}
    if k != 'bone': return None
    m = re.match(r'(distal|middle|proximal) phalanx of (.+)', bl)
    if m:
        ph = {'distal': ('distal', 'distalis'), 'middle': ('media', 'media'), 'proximal': ('proximal', 'proximalis')}[m.group(1)]
        d = DIG_HAND.get(m.group(2)) or DIG_FOOT.get(m.group(2))
        return f'Falange {ph[0]} del {d[0]}{es_side("f", s)}', f'Phalanx {ph[1]} {d[1]}{la_side("f", s)}', {}
    m = re.match(r'(\w+) (cervical|thoracic|lumbar) vertebra', bl)
    if m:
        n = ORD[m.group(1)]; v = VERT[m.group(2)]
        return f'{ES_ORD_F[n].capitalize()} vértebra {v[0]} ({v[2]}{n})', f'Vertebra {v[1]} {ROM[n]} ({v[2]}{n})', {}
    m = re.match(r'(\w+) rib', bl)
    if m and m.group(1) in ORD:
        n = ORD[m.group(1)]; extra = ' (verdadera)' if n <= 7 else ' (flotante)' if n >= 11 else ' (falsa)'
        return f'{ES_ORD_F[n].capitalize()} costilla{es_side("f", s)}{extra}', f'Costa {ROM[n]}{la_side("f", s)}', {'n': n}
    m = re.match(r'(\w+) (metacarpal|metatarsal) bone', bl)
    if m:
        n = ORD[m.group(1)]; mc = m.group(2) == 'metacarpal'
        return f'{ES_ORD_M[n].capitalize() if n != 1 else "Primer"} {"metacarpiano" if mc else "metatarsiano"}{es_side("m", s)}', f'Os {"metacarpi" if mc else "metatarsi"} {ROM[n]}{la_side("n", s)}', {}
    if bl in BONES:
        es, g, la, lg = BONES[bl]
        return es + es_side(g, s), la + (la_side(lg, s) if lg else ''), {}
    print('HUESO SIN PLANTILLA:', lab, file=sys.stderr); return None

# ---------------- portugués -> español ----------------
PHRASE = [  # (regex pt, es) aplicadas antes que las palabras
    (r'\bdo joelho\b', 'de la rodilla'), (r'\bdo pé\b', 'del pie'), (r'\bda mão\b', 'de la mano'), (r'\bdo pescoço\b', 'del cuello'), (r'\bdo braço\b', 'del brazo'),
    (r'\bdo antebraço\b', 'del antebrazo'), (r'\bdo quadril\b', 'de la cadera'), (r'\bdo cotovelo\b', 'del codo'), (r'\bdo punho\b', 'de la muñeca'), (r'\bda perna\b', 'de la pierna'),
    (r'\bda costela\b', 'de la costilla'), (r'\bdas costelas\b', 'de las costillas'), (r'\bdo olho\b', 'del ojo'), (r'\bdo fígado\b', 'del hígado'), (r'\bdo abdome\b', 'del abdomen'),
    (r'\bda pálpebra superior\b', 'del párpado superior'), (r'\bda pálpebra inferior\b', 'del párpado inferior'), (r'\bda pálpebra\b', 'del párpado'), (r'\bdo dedo mínimo\b', 'del dedo meñique'),
    (r'\bdo hálux\b', 'del dedo gordo'), (r'\bdo polegar\b', 'del pulgar'), (r'\bda cabeça\b', 'de la cabeza'), (r'\bdo tórax\b', 'del tórax'), (r'\bda ponte\b', 'del puente'),
    (r'\bda orelha\b', 'de la oreja'), (r'\bdo ânus\b', 'del ano'), (r'\bda língua\b', 'de la lengua'), (r'\bdo véu palatino\b', 'del velo del paladar'), (r'\bdo cerebelo\b', 'del cerebelo'),
    (r'\bda faringe\b', 'de la faringe'), (r'\bda aorta\b', 'de la aorta'), (r'\bárvore\b', 'árbol'), (r'\bÁrvore\b', 'Árbol'), (r'\bpálpebra\b', 'párpado'), (r'\bPálpebra\b', 'Párpado'),
    (r'\bda lente\b', 'del cristalino'), (r'\bLente\b', 'Cristalino'), (r'\blente\b', 'cristalino'), (r'\bPonte\b', 'Puente'), (r'\bdo carpo\b', 'del carpo'), (r'\bdo tarso\b', 'del tarso'),
    (r'\bartéria basilar\b', 'arteria basilar'), (r'\bArtéria basilar\b', 'Arteria basilar'), (r'\b[Cc]olo (ascendente|descendente|transverso|sigmoide)', lambda m: ('Colon ' if m.group(0)[0]=='C' else 'colon ') + m.group(1)), (r'\bpelo trato\b', 'por el tracto'), (r'\bcom o\b', 'con el'), (r'\bcom\b', 'con'), (r'\bpênis\b', 'pene'), (r'\bzônula ciliar\b', 'zónula ciliar'), (r'\bsubstância branca\b', 'sustancia blanca'),
    (r'\bglobo pálido\b', 'globo pálido'), (r'\bfórnice\b', 'fórnix'), (r'\bvaso\b', 'vaso'), (r'\bseio coronário\b', 'seno coronario'), (r'\bmedula oblonga\b', 'médula oblonga (bulbo raquídeo)'),
]
W = {
    'do': 'del', 'da': 'de la', 'dos': 'de los', 'das': 'de las', 'o': 'el', 'e': 'y', 'para': 'para', 'de': 'de',
    'artéria': 'arteria', 'artérias': 'arterias', 'veia': 'vena', 'veias': 'venas', 'ramo': 'ramo', 'ramos': 'ramos', 'direito': 'derecho', 'esquerdo': 'izquierdo', 'direita': 'derecha', 'esquerda': 'izquierda', 'direitos': 'derechos', 'esquerdos': 'izquierdos',
    'segmentar': 'segmentaria', 'parte': 'parte', 'dedo': 'dedo', 'dedos': 'dedos', 'cabeça': 'cabeza', 'falange': 'falange', 'pé': 'pie', 'média': 'media', 'médio': 'medio', 'osso': 'hueso', 'ossos': 'huesos', 'hepática': 'hepática',
    'mínimo': 'meñique', 'longo': 'largo', 'longa': 'larga', 'longos': 'largos', 'giro': 'circunvolución (giro)', 'nervo': 'nervio', 'cerebral': 'cerebral', 'cartilagem': 'cartílago', 'curto': 'corto', 'curta': 'corta', 'curtos': 'cortos',
    'polegar': 'pulgar', 'tronco': 'tronco', 'segundo': 'segundo', 'costela': 'costilla', 'músculos': 'músculos', 'ulnar': 'cubital', 'vértebra': 'vértebra', 'reto': 'recto', 'reta': 'recta', 'comum': 'común', 'comuns': 'comunes',
    'hálux': 'dedo gordo', 'própria': 'propia', 'próprias': 'propias', 'tributária': 'tributaria', 'terceiro': 'tercer', 'primeiro': 'primer', 'primeira': 'primera', 'segunda': 'segunda', 'terceira': 'tercera', 'quarta': 'cuarta', 'quarto': 'cuarto',
    'quinta': 'quinta', 'quinto': 'quinto', 'sexta': 'sexta', 'sétima': 'séptima', 'oitava': 'octava', 'nona': 'novena', 'décima': 'décima', 'circunflexa': 'circunfleja', 'circunflexo': 'circunflejo', 'arco': 'arco', 'interna': 'interna', 'maior': 'mayor',
    'pescoço': 'cuello', 'adutor': 'aductor', 'corpo': 'cuerpo', 'mão': 'mano', 'joelho': 'rodilla', 'tórax': 'tórax', 'ventrículo': 'ventrículo', 'profunda': 'profunda', 'profundo': 'profundo', 'coronária': 'coronaria', 'lobo': 'lóbulo',
    'epigástrica': 'epigástrica', 'ilíaca': 'ilíaca', 'anular': 'anular', 'glândula': 'glándula', 'valva': 'válvula', 'descendente': 'descendente', 'peitoral': 'pectoral', 'abdutor': 'abductor', 'segmento': 'segmento', 'fígado': 'hígado',
    'interóssea': 'interósea', 'interósseo': 'interóseo', 'interósseos': 'interóseos', 'intermédia': 'intermedia', 'intermédio': 'intermedio', 'ascendente': 'ascendente', 'ducto': 'conducto', 'ductos': 'conductos', 'pênis': 'pene', 'cólica': 'cólica', 'venoso': 'venoso',
    'escápula': 'escápula', 'úmero': 'húmero', 'semilunar': 'semilunar', 'trapézio': 'trapecio', 'menor': 'menor', 'oblíquo': 'oblicuo', 'oblíqua': 'oblicua', 'redondo': 'redondo', 'levantador': 'elevador', 'levantadores': 'elevadores',
    'bíceps': 'bíceps', 'lumbrical': 'lumbrical', 'lumbricais': 'lumbricales', 'fibular': 'fibular', 'caudado': 'caudado', 'colículo': 'colículo', 'suprarrenal': 'suprarrenal', 'calosomarginal': 'callosomarginal',
    'nasal': 'nasal', 'faringe': 'faringe', 'comunicante': 'comunicante', 'escaleno': 'escaleno', 'deltoide': 'deltoides', 'serrátil': 'serrato', 'semiespinal': 'semiespinoso', 'longuíssimo': 'longísimo', 'esplênio': 'esplenio',
    'iliocostal': 'iliocostal', 'tríceps': 'tríceps', 'pronador': 'pronador', 'quadrado': 'cuadrado', 'glúteo': 'glúteo', 'oponente': 'oponente', 'vasto': 'vasto', 'constritor': 'constrictor', 'membrana': 'membrana', 'válvula': 'valva',
    'corióidea': 'coroidea', 'pancreaticoduodenal': 'pancreaticoduodenal', 'tíreo-hióideo': 'tirohioideo', 'tíreo-hióidea': 'tirohioidea', 'cricotireóideo': 'cricotiroideo', 'rotadores': 'rotadores', 'intercostais': 'intercostales', 'externo': 'externo', 'externa': 'externa', 'externos': 'externos',
    'dorsais': 'dorsales', 'papilar': 'papilar', 'cúspide': 'valva', 'sulco': 'surco', 'mesentérica': 'mesentérica', 'digitais': 'digitales', 'óptico': 'óptico', 'óptica': 'óptica', 'canino': 'canino', 'calcâneo': 'calcáneo', 'calcâneos': 'calcáneos',
    'estilo-hióideo': 'estilohioideo', 'umeral': 'humeral', 'gêmeo': 'gemelo', 'gastrocnêmio': 'gastrocnemio', 'pós-central': 'poscentral', 'pré-central': 'precentral', 'cápsula': 'cápsula', 'tálamo': 'tálamo', 'estria': 'estría',
    'braço': 'brazo', 'tendão': 'tendón', 'véu': 'velo', 'cone': 'cono', 'cavidade': 'cavidad', 'átrio': 'atrio', 'pericalosa': 'pericallosa', 'pontina': 'pontina', 'carótida': 'carótida', 'subclávia': 'subclavia',
    'supraescapular': 'supraescapular', 'musculofrênica': 'musculofrénica', 'cardíaca': 'cardiaca', 'magna': 'magna', 'frênica': 'frénica', 'gástrica': 'gástrica', 'gastromental': 'gastroepiploica', 'ileocólica': 'ileocólica',
    'divisão': 'división', 'antebraço': 'antebrazo', 'testicular': 'testicular', 'glútea': 'glútea', 'poplítea': 'poplítea', 'safena': 'safena', 'trato': 'tracto', 'gânglio': 'ganglio', 'oitava': 'octava', 'nona': 'novena',
    'posteriores': 'posteriores', 'lombar': 'lumbar', 'lombares': 'lumbares', 'hemisfério': 'hemisferio', 'caloso': 'calloso', 'comissura': 'comisura', 'fórnice': 'fórnix', 'tendíneo': 'tendinoso', 'rafe': 'rafe', 'aritenóideo': 'aritenoideo',
    'tireóidea': 'tiroidea', 'parede': 'pared', 'tricúspide': 'tricúspide', 'hepático': 'hepático', 'pâncreas': 'páncreas', 'colo': 'cuello', 'tênia': 'tenia', 'jejuno': 'yeyuno', 'íleo': 'íleon', 'parva': 'parva', 'pancreática': 'pancreática',
    'plantares': 'plantares', 'zigomático': 'cigomático', 'mandíbula': 'mandíbula', 'clavícula': 'clavícula', 'esterno': 'esternón', 'rádio': 'radio', 'escafoide': 'escafoides', 'fêmur': 'fémur', 'patela': 'rótula', 'tálus': 'astrágalo',
    'concha': 'cornete', 'digástrico': 'digástrico', 'milo-hióideo': 'milohioideo', 'gênio-hióideo': 'genihioideo', 'intertransversários': 'intertransversos', 'intertransversário': 'intertransverso', 'esternocleidomastóideo': 'esternocleidomastoideo',
    'omo-hióideo': 'omohioideo', 'esterno-hióideo': 'esternohioideo', 'esternotireóideo': 'esternotiroideo', 'supraespinal': 'supraespinoso', 'infraespinal': 'infraespinoso', 'subclávio': 'subclavio', 'interespinais': 'interespinosos', 'interespinal': 'interespinoso',
    'ancôneo': 'ancóneo', 'abdome': 'abdomen', 'braquiorradial': 'braquiorradial', 'puborretal': 'puborrectal', 'ânus': 'ano', 'máximo': 'mayor', 'palmares': 'palmares', 'pectíneo': 'pectíneo', 'grácil': 'grácil', 'sartório': 'sartorio',
    'semimembranáceo': 'semimembranoso', 'semitendíneo': 'semitendinoso', 'poplíteo': 'poplíteo', 'sóleo': 'sóleo', 'lóbulo': 'lobulillo', 'cíngulo': 'cíngulo', 'ínsula': 'ínsula', 'núcleo': 'núcleo', 'putame': 'putamen',
    'hipocampo': 'hipocampo', 'amigdaloide': 'amigdalino', 'para-hipocampal': 'parahipocampal', 'gengiva': 'encía', 'tróclea': 'tróclea', 'anel': 'anillo', 'corioide': 'coroides', 'vítreo': 'vítreo', 'coroa': 'corona', 'câmara': 'cámara',
    'olho': 'ojo', 'córnea': 'córnea', 'zônula': 'zónula', 'lago': 'lago', 'canalículo': 'canalículo', 'saco': 'saco', 'lacrimonasal': 'nasolagrimal', 'mesencéfalo': 'mesencéfalo', 'medula': 'médula', 'corniculada': 'corniculada',
    'genioglosso': 'geniogloso', 'hioglosso': 'hiogloso', 'ariepiglótico': 'ariepiglótico', 'tireoaritenóideo': 'tiroaritenoideo', 'aritenóidea': 'aritenoidea', 'elástico': 'elástico', 'timo': 'timo', 'brônquio': 'bronquio', 'rim': 'riñón',
    'deferente': 'deferente', 'epidídimo': 'epidídimo', 'testículo': 'testículo', 'pré-cuneal': 'precuneal', 'pré-frontal': 'prefrontal', 'talamoperfurante': 'talamoperforante', 'temporoccipital': 'temporooccipital', 'esfenoidal': 'esfenoidal',
    'oftálmica': 'oftálmica', 'hipotalâmico': 'hipotalámico', 'pós-comunicante': 'poscomunicante', 'pré-comunicante': 'precomunicante', 'cava': 'cava', 'tireocervical': 'tirocervical', 'suprema': 'suprema', 'deltóideo': 'deltoideo',
    'jugular': 'yugular', 'braquiocefálica': 'braquiocefálica', 'hemiázigo': 'hemiácigos', 'ázigo': 'ácigos', 'esplênica': 'esplénica', 'uretérico': 'ureteral', 'cefálica': 'cefálica', 'cotovelo': 'codo', 'basílica': 'basílica', 'rede': 'red',
    'cecal': 'cecal', 'sigmóidea': 'sigmoidea', 'retal': 'rectal', 'iliolombar': 'iliolumbar', 'obturatória': 'obturatriz', 'pudenda': 'pudenda', 'perfurantes': 'perforantes', 'perfurante': 'perforante', 'arqueada': 'arqueada', 'supraorbital': 'supraorbitario',
    'retináculo': 'retináculo', 'flexores': 'flexores', 'punho': 'muñeca', 'perna': 'pierna', 'etmoide': 'etmoides', 'esfenoide': 'esfenoides', 'vômer': 'vómer', 'áxis': 'axis', 'hioide': 'hioides', 'manúbrio': 'manubrio', 'processo': 'apófisis',
    'xifoide': 'xifoides', 'sacro': 'sacro', 'íntimos': 'íntimos', 'internos': 'internos', 'interno': 'interno', 'diafragma': 'diafragma', 'esfíncter': 'esfínter', 'períneo': 'periné', 'telencéfalo': 'telencéfalo', 'forame': 'agujero', 'plexo': 'plexo',
    'habênula': 'habénula', 'lâmina': 'lámina', 'fossa': 'fosa', 'túber': 'túber', 'cinéreo': 'cinereum', 'tentório': 'tienda', 'orelha': 'oreja', 'hipófise': 'hipófisis', 'mamilar': 'mamilar', 'aqueduto': 'acueducto', 'pedúnculo': 'pedúnculo',
    'úvula': 'úvula', 'língua': 'lengua', 'traqueia': 'tráquea', 'epiglote': 'epiglotis', 'hioepiglótico': 'hioepiglótico', 'tireoepiglótico': 'tiroepiglótico', 'cricóidea': 'cricoidea', 'esôfago': 'esófago', 'estômago': 'estómago', 'baço': 'bazo',
    'cístico': 'cístico', 'vesícula': 'vesícula', 'pancreáticos': 'pancreáticos', 'pancreático': 'pancreático', 'parênquima': 'parénquima', 'mesocolo': 'mesocolon', 'mesocólica': 'mesocólica', 'omental': 'epiploica', 'livre': 'libre',
    'mesentério': 'mesenterio', 'intestino': 'intestino', 'delgado': 'delgado', 'junção': 'unión', 'mesoapêndice': 'mesoapéndice', 'apêndice': 'apéndice', 'bexiga': 'vejiga', 'urinária': 'urinaria', 'próstata': 'próstata', 'esponjoso': 'esponjoso',
    'glande': 'glande', 'temporais': 'temporales', 'lobar': 'lobar', 'subsuperior': 'subsuperior', 'acessório': 'accesorio', 'acessória': 'accesoria', 'braquiocefálico': 'braquiocefálico', 'esofágica': 'esofágica', 'esofágicos': 'esofágicos', 'seio': 'seno',
    'coronário': 'coronario', 'diagonal': 'diagonal', 'pré-hepática': 'prehepática', 'celíaca': 'celíaca', 'celíaco': 'celíaco', 'gastroduodenal': 'gastroduodenal', 'cauda': 'cola', 'metacarpais': 'metacarpianas', 'metacarpal': 'metacarpiana',
    'metatarsal': 'metatarsiana', 'apendicular': 'apendicular', 'mediana': 'mediana', 'quiasma': 'quiasma', 'canal': 'conducto', 'linha': 'línea', 'alba': 'alba', 'nervos': 'nervios', 'vermiano': 'vermiano', 'axilar': 'axilar', 'toracodorsal': 'toracodorsal',
    'marginal': 'marginal', 'arterial': 'arterial', 'subcostal': 'subcostal', 'carpal': 'carpiana', 'tarsal': 'tarsiana', 'etmoidal': 'etmoidal', 'nasociliar': 'nasociliar', 'maxila': 'maxilar', 'abdominal': 'abdominal', 'principal': 'principal',
    'tarso': 'tarso', 'contenção': 'contención', 'vocal': 'vocal', 'cricoaritenóideo': 'cricoaritenoideo', 'geniculado': 'geniculado', 'angular': 'angular', 'obturador': 'obturador', 'tensor': 'tensor', 'transverso': 'transverso', 'transversa': 'transversa',
    'espinal': 'espinal', 'oblonga': 'oblonga', 'molar': 'molar', 'pré-molar': 'premolar', 'incisivo': 'incisivo', 'paracentral': 'paracentral', 'intermediomedial': 'intermediomedial', 'ventricular': 'ventricular', 'segmento': 'segmento', 'sesamoides': 'sesamoideos',
    'lacrimal': 'lagrimal', 'ciliar': 'ciliar', 'trabécula': 'trabécula', 'apical': 'apical', 'central': 'central', 'fáscia': 'fascia', 'lata': 'lata', 'piriforme': 'piriforme', 'magno': 'mayor', 'interventricular': 'interventricular', 'aorta': 'aorta',
    'septal': 'septal', 'terminal': 'terminal', 'reto': 'recto', 'escápula': 'escápula', 'cabeças': 'cabezas', 'mitral': 'mitral', 'ureter': 'uréter', 'seminal': 'seminal', 'retina': 'retina', 'esclera': 'esclerótica', 'bulbo': 'bulbo', 'íris': 'iris',
    'cavernoso': 'cavernoso', 'quadril': 'cadera', 'piramidal': 'piramidal', 'pisiforme': 'pisiforme', 'capitato': 'grande (capitado)', 'hamato': 'ganchoso', 'trapezoide': 'trapezoide', 'fíbula': 'peroné', 'navicular': 'navicular', 'cuboide': 'cuboides',
    'cuneiforme': 'cuneiforme', 'tíbia': 'tibia', 'ulna': 'cúbito', 'platisma': 'platisma', 'psoas': 'psoas', 'ilíaco': 'ilíaco', 'supinador': 'supinador', 'isquiococcígeo': 'isquiococcígeo', 'iliococcígeo': 'iliococcígeo', 'pubococcígeo': 'pubococcígeo',
    'coracobraquial': 'coracobraquial', 'subescapular': 'subescapular', 'romboide': 'romboides', 'esternocostal': 'esternocostal', 'clavicular': 'clavicular', 'acromial': 'acromial', 'salpingofaríngeo': 'salpingofaríngeo', 'pterigomandibular': 'pterigomandibular',
    'estilofaríngeo': 'estilofaríngeo', 'palatofaríngeo': 'palatofaríngeo', 'submandibular': 'submandibular', 'sublingual': 'sublingual', 'insular': 'insular', 'talamogeniculada': 'talamogeniculada', 'polar': 'polar', 'vertebral': 'vertebral',
    'costocervical': 'costocervical', 'escapular': 'escapular', 'intercostal': 'intercostal', 'toracoacromial': 'toracoacromial', 'colateral': 'colateral', 'palatino': 'palatino', 'lingular': 'lingular', 'mesentérica': 'mesentérica', 'flexor': 'flexor',
    'extensor': 'extensor', 'pélvis': 'pelvis', 'supra': 'supra', 'medular': 'medular', 'branca': 'blanca', 'septo': 'septo', 'pálido': 'pálido', 'globo': 'globo', 'fusiforme': 'fusiforme', 'supramarginal': 'supramarginal', 'alar': 'alar',
    'oftálmico': 'oftálmico', 'troclear': 'troclear', 'infratroclear': 'infratroclear', 'supratroclear': 'supratroclear', 'iliotibial': 'iliotibial', 'atlas': 'atlas', 'orbital': 'orbitaria', 'pineal': 'pineal', 'interpeduncular': 'interpeduncular',
    'hipotálamo': 'hipotálamo', 'ponte': 'puente', 'sulco': 'surco', 'vertical': 'vertical', 'lingual': 'lingual', 'testículo': 'testículo', 'epidídimo': 'epidídimo', 'mediobasilar': 'mediobasal', 'laterobasilar': 'laterobasal', 'basilar': 'basal',
    'circunflexo': 'circunflejo', 'pancreaticoduodenais': 'pancreaticoduodenales', 'rotador': 'rotador', 'mediano': 'mediano', 'frontobasilar': 'frontobasal', 'substância': 'sustancia', 'indicador': 'índice', 'bronquial': 'bronquial', 'brônquica': 'bronquial', 'linfático': 'linfático', 'tímica': 'tímica', 'gástricas': 'gástricas',
}
FEM_HEADS = {'arteria', 'vena', 'parte', 'falange', 'vértebra', 'costilla', 'cabeza', 'glándula', 'válvula', 'valva', 'membrana', 'cápsula', 'estría', 'cavidad', 'aurícula', 'pared', 'división', 'tributaria', 'red', 'fosa', 'lámina', 'comisura', 'tenia', 'unión',
             'vesícula', 'vejiga', 'próstata', 'córnea', 'retina', 'esclerótica', 'iris', 'lengua', 'tráquea', 'epiglotis', 'faringe', 'oreja', 'hipófisis', 'úvula', 'zónula', 'cámara', 'corona', 'encía', 'tróclea', 'ínsula', 'médula', 'fascia', 'línea',
             'circunvolución', 'arterias', 'venas', 'amígdala', 'cola', 'apófisis', 'aorta', 'cara', 'trabécula', 'rafe', 'tienda', 'trompa', 'sustancia', 'cisura'}

def ortho(w):
    for a, b in [('ções', 'ciones'), ('ção', 'ción'), ('ões', 'ones'), ('ão', 'ón'), ('lh', 'll'), ('nh', 'ñ'), ('ê', 'é'), ('â', 'á'), ('ô', 'ó'), ('õ', 'o'), ('ç', 'z'), ('ss', 's')]: w = w.replace(a, b)
    return w
MISSING = set()
def pt2es(pt):
    s = pt
    for a, b in PHRASE: s = re.sub(a, b, s)
    out = []
    for tok in re.split(r'(\s+|[(),–])', s):
        if not tok or tok.isspace() or tok in '(),–': out.append(tok); continue
        low = tok.lower()
        if low in W: t = W[low]
        elif re.match(r'^[a-z]?\d+$|^[ivx]+$|^[CTLS]\d', tok): t = tok
        else: t = ortho(low); MISSING.add(low) if t == low and not re.match(r'^[a-zñáéíóú-]+$', low) else None; (MISSING.add(low) if t != low else None)
        if tok[0].isupper(): t = t[0].upper() + t[1:]
        if re.match(r'^[IVX]+$', tok): t = tok
        out.append(t)
    s = ''.join(out)
    s = re.sub(r'\bde el\b', 'del', s); s = re.sub(r'\ba el\b', 'al', s)
    # concordancia: sustantivos que cambian de género (pt f -> es m) arrastran a sus adjetivos hasta la siguiente preposición
    toks = s.split(' '); MASC_NEW = {'cartílago', 'árbol', 'párpado', 'cristalino', 'puente'}; MASC = MASC_NEW | {'ramo', 'segmento', 'tronco', 'conducto', 'lóbulo', 'bronquio', 'atrio', 'hueso', 'músculo', 'nervio', 'ganglio', 'disco', 'surco', 'giro', 'núcleo', 'arco', 'plexo', 'seno', 'canal', 'tracto', 'ligamento', 'tendón', 'vaso', 'colon', 'tarso'}
    FEM = FEM_HEADS
    cur = None
    for i, t in enumerate(toks):
        lw = t.lower().strip('(),')
        if lw in ('de', 'del', 'la', 'los', 'las', 'y', 'con', 'para', 'al'):
            if lw in ('de', 'del', 'y', 'con', 'para', 'al'): cur = None
            continue
        if lw in MASC: cur = 'm'; continue
        if lw in FEM: cur = 'f'; continue
        if cur == 'm':
            if lw == 'segmentaria': toks[i] = t.replace('segmentaria', 'segmentario')
            elif lw in ('izquierda', 'derecha', 'superior', 'inferior') and any(x.lower() in MASC_NEW for x in toks[:i]): toks[i] = {'izquierda': 'izquierdo', 'derecha': 'derecho'}.get(lw, t)
    s = ' '.join(toks)
    return s

# ---------------- latín de músculos ----------------
LAT_TOKENS = set('abductor adductor brevis longus magnus minimus anconeus aryepiglotticus brachialis brachioradialis coccygeus coracobrachialis digastricus extensor carpi radialis ulnaris digiti minimi digitorum hallucis indicis pollicis flexor accessorius profundus superficialis gemellus inferior superior genioglossus geniohyoideus gluteus maximus medius iliacus iliococcygeus iliocostalis cervicis lumborum thoracis hyoglossus infraspinatus interspinalis levator palpebrae superioris scapulae veli palatini longissimus capitis longus colli mylohyoideus obliquus obturator externus internus omohyoideus opponens palatopharyngeus palmaris pectineus pectoralis minor major piriformis plantaris platysma popliteus pronator quadratus psoas pubococcygeus puborectalis femoris rectus anterior lateralis posterior rhomboideus salpingopharyngeus sartorius scalenus semimembranosus semispinalis semitendinosus serratus soleus spinalis splenius sternocleidomastoideus sternohyoideus sternothyroideus stylohyoideus stylopharyngeus subclavius subscapularis supinator supraspinatus tensor fasciae latae teres thyrohyoideus tibialis transversus vastus intermedius lateralis medialis vocalis uvulae'.split())
LAT_FIX = {'digastric': 'digastricus', 'geniohyoid': 'geniohyoideus', 'mylohyoid': 'mylohyoideus', 'omohyoid': 'omohyoideus', 'rhomboid': 'rhomboideus', 'sternocleidomastoid': 'sternocleidomastoideus', 'sternohyoid': 'sternohyoideus',
           'sternothyroid': 'sternothyroideus', 'stylohyoid': 'stylohyoideus', 'thyrohyoid': 'thyrohyoideus', 'infraspinatus muscle': 'infraspinatus', 'fibularis brevis': 'fibularis brevis', 'fibularis longus': 'fibularis longus', 'fibularis tertius': 'fibularis tertius',
           'external oblique': 'obliquus externus abdominis', 'inferior oblique': 'obliquus inferior bulbi', 'superior oblique': 'obliquus superior bulbi', 'inferior rectus': 'rectus inferior bulbi', 'superior rectus': 'rectus superior bulbi', 'lateral rectus': 'rectus lateralis bulbi',
           'medial rectus': 'rectus medialis bulbi', 'uvular muscle': 'uvulae', 'transverse arytenoid': 'arytenoideus transversus', 'oblique arytenoid': 'arytenoideus obliquus', 'lateral crico-arytenoid': 'cricoarytenoideus lateralis', 'posterior crico-arytenoid': 'cricoarytenoideus posterior',
           'thyro-arytenoid': 'thyroarytenoideus', 'inferior pharyngeal constrictor': 'constrictor pharyngis inferior', 'middle pharyngeal constrictor': 'constrictor pharyngis medius', 'superior pharyngeal constrictor': 'constrictor pharyngis superior',
           'external intercostal muscle': 'intercostalis externus', 'internal intercostal muscle': 'intercostalis internus', 'innermost intercostal muscle': 'intercostalis intimus', 'abductor digiti minimi of hand': 'abductor digiti minimi manus',
           'abductor digiti minimi of foot': 'abductor digiti minimi pedis', 'flexor digiti minimi brevis of hand': 'flexor digiti minimi brevis manus', 'flexor digiti minimi brevis of foot': 'flexor digiti minimi brevis pedis', 'opponens digiti minimi of hand': 'opponens digiti minimi manus',
           'opponens digiti minimi of foot': 'opponens digiti minimi pedis', 'external anal sphincter': 'sphincter ani externus', 'diaphragm': 'Diaphragma', 'cervical rotator': 'rotator cervicis', 'thoracic rotator': 'rotator thoracis', 'lumbar rotator': 'rotator lumborum',
           'serratus anterior': 'serratus anterior', 'tibialis anterior': 'tibialis anterior', 'teres major': 'teres major', 'teres minor': 'teres minor', 'adductor minimus': 'adductor minimus', 'flexor accessorius': 'quadratus plantae (flexor accessorius)', 'extensor digitorum': 'extensor digitorum',
           'pectoralis minor': 'pectoralis minor', 'psoas major': 'psoas major', 'quadratus femoris': 'quadratus femoris', 'rectus femoris': 'rectus femoris', 'tensor fasciae latae': 'tensor fasciae latae', 'interspinalis thoracis': 'interspinalis thoracis', 'levator scapulae': 'levator scapulae', 'transversus thoracis': 'transversus thoracis'}
PART_LA = {'clavicular part of deltoid': 'Pars clavicularis musculi deltoidei', 'acromial part of deltoid': 'Pars acromialis musculi deltoidei', 'spinal part of deltoid': 'Pars spinalis musculi deltoidei',
           'descending part of trapezius': 'Pars descendens musculi trapezii', 'transverse part of trapezius': 'Pars transversa musculi trapezii', 'ascending part of trapezius': 'Pars ascendens musculi trapezii',
           'clavicular part of pectoralis major': 'Pars clavicularis musculi pectoralis majoris', 'sternocostal part of pectoralis major': 'Pars sternocostalis musculi pectoralis majoris', 'abdominal part of pectoralis major': 'Pars abdominalis musculi pectoralis majoris',
           'long head of biceps brachii': 'Caput longum musculi bicipitis brachii', 'short head of biceps brachii': 'Caput breve musculi bicipitis brachii', 'long head of triceps brachii': 'Caput longum musculi tricipitis brachii',
           'lateral head of triceps brachii': 'Caput laterale musculi tricipitis brachii', 'medial head of triceps brachii': 'Caput mediale musculi tricipitis brachii', 'long head of biceps femoris': 'Caput longum musculi bicipitis femoris',
           'short head of biceps femoris': 'Caput breve musculi bicipitis femoris', 'lateral head of gastrocnemius': 'Caput laterale musculi gastrocnemii', 'medial head of gastrocnemius': 'Caput mediale musculi gastrocnemii',
           'humeral head of pronator teres': 'Caput humerale musculi pronatoris teretis', 'ulnar head of pronator teres': 'Caput ulnare musculi pronatoris teretis'}
def muscle_latin(it):
    b = base_en(it['label']).lower(); s = side_of(it['label'])
    if b in PART_LA: return PART_LA[b]
    if b in LAT_FIX:
        v = LAT_FIX[b]; return v if v[0].isupper() else 'Musculus ' + v
    toks = b.replace('-', ' ').split()
    if toks and all(t in LAT_TOKENS for t in toks): return 'Musculus ' + b
    return None

# ---------------- salida ----------------
out = {}
for it in parts:
    sp = special(it)
    if sp: es, la, extra = sp
    else:
        es = pt2es(it['pt']); extra = {}
        la = muscle_latin(it) if it['kind'] == 'muscle' or (it['kind'] == 'organ' and 'músculo' in it['pt'].lower()) else None
        if la and side_of(it['label']) and la.startswith('Musculus'): la += ' ' + ('dexter' if side_of(it['label']) == 'r' else 'sinister')
    es = es[0].upper() + es[1:]
    out[it['key']] = [es, it['label'], la, it['kind'], it['group'], it['color'], 1 if it.get('keep') else 0, extra or 0]
open('/home/user/atlas/src/data/detail-names.js', 'w').write('// Nombres de las piezas detalladas (generado por tools/names.py). [es, en (FMA), latín, tipo, grupo base, color, conservar grupo, extra]\nexport default ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('piezas', len(out), 'con latín', sum(1 for v in out.values() if v[2]))
print('palabras sin diccionario (ortografía aplicada):', ' '.join(sorted(MISSING))[:3000])
