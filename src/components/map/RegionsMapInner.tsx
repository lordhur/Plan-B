'use client'

import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { ArrowLeft, Check, Crosshair, Loader2, Radar, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { MapContainer, useMap } from 'react-leaflet'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import {
  MAX_RADIUS_KM,
  MIN_RADIUS_KM,
  syncGeoFromStorage,
  useLocationFilter,
  type BBox,
} from '@/lib/locationFilter'
import { useLang } from '@/lib/i18n'

/** GeoJSON officiels simplifiés (chargés dans le navigateur). */
const REGIONS_URL =
  'https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/regions-version-simplifiee.geojson'
const DEPTS_URL =
  'https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/departements-version-simplifiee.geojson'

/** 13 régions métropolitaines. */
const METRO_REGIONS = new Set([
  '84',
  '27',
  '53',
  '24',
  '94',
  '44',
  '11',
  '76',
  '32',
  '28',
  '75',
  '52',
  '93',
])

/** Cadre de la France entière (vue initiale). */
const FRANCE_BOUNDS: L.LatLngBoundsExpression = [
  [41.1, -5.4],
  [51.3, 9.8],
]

/** Département → code région (table officielle). */
const DEPT_TO_REGION: Record<string, string> = {
  '01': '84',
  '02': '32',
  '03': '84',
  '04': '93',
  '05': '93',
  '06': '93',
  '07': '84',
  '08': '44',
  '09': '76',
  '10': '44',
  '11': '76',
  '12': '76',
  '13': '93',
  '14': '28',
  '15': '84',
  '16': '75',
  '17': '75',
  '18': '24',
  '19': '75',
  '21': '27',
  '22': '53',
  '23': '75',
  '24': '75',
  '25': '27',
  '26': '84',
  '27': '28',
  '28': '24',
  '29': '53',
  '30': '76',
  '31': '76',
  '32': '76',
  '33': '75',
  '34': '76',
  '35': '53',
  '36': '24',
  '37': '24',
  '38': '84',
  '39': '27',
  '40': '75',
  '41': '24',
  '42': '84',
  '43': '84',
  '44': '52',
  '45': '24',
  '46': '76',
  '47': '75',
  '48': '76',
  '49': '52',
  '50': '28',
  '51': '44',
  '52': '44',
  '53': '52',
  '54': '44',
  '55': '44',
  '56': '53',
  '57': '44',
  '58': '27',
  '59': '32',
  '60': '32',
  '61': '28',
  '62': '32',
  '63': '84',
  '64': '75',
  '65': '76',
  '66': '76',
  '67': '44',
  '68': '44',
  '69': '84',
  '70': '27',
  '71': '27',
  '72': '52',
  '73': '84',
  '74': '84',
  '75': '11',
  '76': '28',
  '77': '11',
  '78': '11',
  '79': '75',
  '80': '32',
  '81': '76',
  '82': '76',
  '83': '93',
  '84': '93',
  '85': '52',
  '86': '75',
  '87': '75',
  '88': '44',
  '89': '27',
  '90': '27',
  '91': '11',
  '92': '11',
  '93': '11',
  '94': '11',
  '95': '11',
  '2A': '94',
  '2B': '94',
}

/**
 * Villes majeures de France [nom, lat, lon, population, département].
 * Complément de l'API geo.api.gouv.fr (limitée à 100 résultats par appel).
 */
const TOP_CITIES: [string, number, number, number, string][] = [
  ['Paris', 48.8566, 2.3522, 2102650, '75'],
  ['Marseille', 43.2965, 5.3698, 873076, '13'],
  ['Lyon', 45.764, 4.8357, 522969, '69'],
  ['Toulouse', 43.6047, 1.4442, 498003, '31'],
  ['Nice', 43.7102, 7.262, 342295, '06'],
  ['Nantes', 47.2184, -1.5536, 320732, '44'],
  ['Montpellier', 43.6108, 3.8767, 302454, '34'],
  ['Strasbourg', 48.5734, 7.7521, 287228, '67'],
  ['Bordeaux', 44.8378, -0.5792, 259809, '33'],
  ['Lille', 50.6292, 3.0573, 236234, '59'],
  ['Rennes', 48.1173, -1.6778, 225081, '35'],
  ['Reims', 49.2583, 4.0317, 182211, '51'],
  ['Saint-Étienne', 45.4397, 4.3872, 173821, '42'],
  ['Le Havre', 49.4944, 0.1079, 165830, '76'],
  ['Toulon', 43.1242, 5.928, 168701, '83'],
  ['Grenoble', 45.1885, 5.7245, 156389, '38'],
  ['Dijon', 47.322, 5.0415, 158002, '21'],
  ['Angers', 47.4784, -0.5632, 155876, '49'],
  ['Nîmes', 43.8367, 4.3601, 151001, '30'],
  ['Villeurbanne', 45.7719, 4.8902, 155027, '69'],
  ['Clermont-Ferrand', 45.7772, 3.087, 147751, '63'],
  ['Aix-en-Provence', 43.5297, 5.4474, 147122, '13'],
  ['Le Mans', 48.0061, 0.1996, 146105, '72'],
  ['Brest', 48.3904, -4.4861, 142722, '29'],
  ['Tours', 47.3941, 0.6848, 138659, '37'],
  ['Amiens', 49.8985, 2.2958, 135501, '80'],
  ['Limoges', 45.8336, 1.2611, 130879, '87'],
  ['Annecy', 45.8992, 6.1294, 131715, '74'],
  ['Perpignan', 42.6887, 2.8948, 121875, '66'],
  ['Boulogne-Billancourt', 48.8352, 2.2413, 120071, '92'],
  ['Metz', 49.1193, 6.1757, 125728, '57'],
  ['Besançon', 47.2378, 6.0241, 119955, '25'],
  ['Orléans', 47.9029, 1.9093, 116685, '45'],
  ['Saint-Denis', 48.9362, 2.3574, 113116, '93'],
  ['Rouen', 49.4432, 1.0999, 114000, '76'],
  ['Mulhouse', 47.7508, 7.3359, 108312, '68'],
  ['Caen', 49.1829, -0.3707, 108793, '14'],
  ['Argenteuil', 48.9472, 2.2467, 110388, '95'],
  ['Nancy', 48.6921, 6.1844, 105334, '54'],
  ['Montreuil', 48.8638, 2.4485, 109897, '93'],
  ['Roubaix', 50.6942, 3.1746, 98828, '59'],
  ['Tourcoing', 50.7239, 3.1612, 99160, '59'],
  ['Avignon', 43.9493, 4.8055, 91921, '84'],
  ['Poitiers', 46.5802, 0.3404, 90033, '86'],
  ['Versailles', 48.8014, 2.1301, 85862, '78'],
  ['Pau', 43.2951, -0.3707, 77130, '64'],
  ['La Rochelle', 46.1603, -1.1511, 79961, '17'],
  ['Calais', 50.9513, 1.8587, 73911, '62'],
  ['Colmar', 48.0794, 7.3585, 69105, '68'],
  ['Bayonne', 43.4933, -1.4748, 53399, '64'],
  ['Ajaccio', 41.9192, 8.7386, 70659, '2A'],
  ['Bastia', 42.6977, 9.4509, 48558, '2B'],
  ['Chambéry', 45.5646, 5.9178, 60299, '73'],
  ['Vannes', 47.6582, -2.7608, 55023, '56'],
  ['Lorient', 47.7483, -3.37, 58304, '56'],
  ['Quimper', 47.996, -4.0978, 64900, '29'],
  ['Saint-Brieuc', 48.5136, -2.7653, 46388, '22'],
  ['Saint-Malo', 48.6493, -2.0257, 47255, '35'],
  ['Laval', 48.0737, -0.7736, 50220, '53'],
  ['Niort', 46.3239, -0.4628, 59059, '79'],
  ['Angoulême', 45.6484, 0.1562, 41740, '16'],
  ['La Roche-sur-Yon', 46.6705, -1.426, 55422, '85'],
  ['Bourg-en-Bresse', 46.2044, 5.2286, 41652, '01'],
  ['Valence', 44.9334, 4.8916, 63189, '26'],
  ['Gap', 44.559, 6.0795, 40895, '05'],
  ['Digne-les-Bains', 44.0923, 6.2357, 17455, '04'],
  ['Privas', 44.735, 4.599, 8465, '07'],
  ['Rodez', 44.3506, 2.5738, 24262, '12'],
  ['Cahors', 44.4475, 1.44, 12355, '46'],
  ['Agen', 44.203, 0.6167, 33576, '47'],
  ['Montauban', 44.0175, 1.355, 61372, '82'],
  ['Albi', 43.9297, 2.148, 49234, '81'],
  ['Carcassonne', 43.213, 2.3491, 47834, '11'],
  ['Foix', 42.9639, 1.6053, 9692, '09'],
  ['Auch', 43.646, 0.586, 21935, '32'],
  ['Tarbes', 43.2333, 0.0783, 42758, '65'],
  ['Mende', 44.518, 3.5013, 12296, '48'],
  ['Le Puy-en-Velay', 45.0428, 3.8829, 19089, '43'],
  ['Aurillac', 44.9261, 2.4406, 26032, '15'],
  ['Guéret', 46.1717, 1.8717, 13266, '23'],
  ['Tulle', 45.2667, 1.7717, 14836, '19'],
  ['Brive-la-Gaillarde', 45.1583, 1.5317, 46916, '19'],
  ['Périgueux', 45.1846, 0.7181, 29896, '24'],
  ['Bergerac', 44.852, 0.4819, 26833, '24'],
  ['Dax', 43.71, -1.0528, 21620, '40'],
  ['Mont-de-Marsan', 43.893, -0.5, 31455, '40'],
  ['Arcachon', 44.6583, -1.1689, 11278, '33'],
  ['Libourne', 44.9156, -0.2417, 24668, '33'],
  ['Saintes', 45.745, -0.6333, 25874, '17'],
  ['Rochefort', 45.9414, -0.9592, 24014, '17'],
  ['Cognac', 45.6956, -0.3289, 18643, '16'],
  ['Châtellerault', 46.8172, 0.5464, 31483, '86'],
  ['Châteauroux', 46.8103, 1.6913, 43741, '36'],
  ['Bourges', 47.081, 2.3988, 64238, '18'],
  ['Nevers', 46.9896, 3.1628, 32990, '58'],
  ['Auxerre', 47.798, 3.5672, 34799, '89'],
  ['Sens', 48.1975, 3.2878, 26688, '89'],
  ['Troyes', 48.2973, 4.0744, 61957, '10'],
  ['Chaumont', 48.1117, 5.1389, 22705, '52'],
  ['Bar-le-Duc', 48.7728, 5.1611, 15538, '55'],
  ['Verdun', 49.1597, 5.3828, 16942, '55'],
  ['Thionville', 49.3589, 6.1686, 40701, '57'],
  ['Forbach', 49.19, 6.9, 21552, '57'],
  ['Épinal', 48.1744, 6.4497, 32078, '88'],
  ['Belfort', 47.638, 6.8628, 46454, '90'],
  ['Vesoul', 47.6214, 6.1542, 15223, '70'],
  ['Lons-le-Saunier', 46.6758, 5.5528, 17393, '39'],
  ['Dole', 47.0931, 5.4906, 23708, '39'],
  ['Chalon-sur-Saône', 46.7831, 4.8558, 45096, '71'],
  ['Mâcon', 46.3067, 4.8317, 33638, '71'],
  ['Roanne', 46.0367, 4.0689, 35349, '42'],
  ['Vichy', 46.1278, 3.4267, 25702, '03'],
  ['Moulins', 46.5642, 3.3325, 19715, '03'],
  ['Montluçon', 46.3408, 2.6031, 36717, '03'],
  ['Vienne', 45.5242, 4.8781, 30306, '38'],
  ['Bourgoin-Jallieu', 45.5861, 5.2736, 28587, '38'],
  ['Montélimar', 44.5581, 4.7508, 40356, '26'],
  ['Briançon', 44.8967, 6.6353, 11604, '05'],
  ['Arles', 43.6769, 4.6278, 50434, '13'],
  ['Martigues', 43.4053, 5.0475, 48188, '13'],
  ['Aubagne', 43.2936, 5.5711, 47535, '13'],
  ['Salon-de-Provence', 43.6406, 5.0972, 44980, '13'],
  ['Fréjus', 43.4331, 6.7372, 55750, '83'],
  ['Draguignan', 43.5369, 6.4644, 40440, '83'],
  ['Hyères', 43.1205, 6.13, 55589, '83'],
  ['Cannes', 43.5528, 7.0174, 73868, '06'],
  ['Antibes', 43.5804, 7.1251, 75538, '06'],
  ['Menton', 43.7764, 7.5028, 29073, '06'],
  ['Grasse', 43.6592, 6.925, 48822, '06'],
  ['Sète', 43.402, 3.6964, 44712, '34'],
  ['Béziers', 43.3442, 3.2158, 80815, '34'],
  ['Narbonne', 43.1839, 3.0036, 55576, '11'],
  ['Alès', 44.1281, 4.0817, 44223, '30'],
  ['Castres', 43.6056, 2.2397, 42700, '81'],
  ['Lunel', 43.6778, 4.1361, 26380, '34'],
  ['Carpentras', 44.0558, 5.0489, 28989, '84'],
  ['Orange', 44.1381, 4.8075, 28919, '84'],
  ['Sisteron', 44.1969, 5.9431, 7506, '04'],
  ['Barcelonnette', 44.3867, 6.6517, 2591, '04'],
  ['Castellane', 43.8472, 6.5128, 1508, '04'],
  ['Embrun', 44.5636, 6.4953, 6188, '05'],
  ['Romans-sur-Isère', 45.0464, 5.0517, 33139, '26'],
  ['Thonon-les-Bains', 46.3706, 6.4797, 34756, '74'],
  ['Chamonix-Mont-Blanc', 45.9237, 6.8694, 8612, '74'],
  ['Aix-les-Bains', 45.6886, 5.915, 30463, '73'],
  ['Albertville', 45.6758, 6.3928, 19295, '73'],
  ['Gex', 46.3333, 6.0583, 13455, '01'],
  ['Belley', 45.7583, 5.6881, 9133, '01'],
  ['Nantua', 46.1528, 5.6064, 3431, '01'],
  ['Saint-Claude', 46.3872, 5.8631, 9103, '39'],
  ['Pontarlier', 46.9061, 6.3547, 17928, '25'],
  ['Morteau', 47.0547, 6.6028, 6850, '25'],
  ['Saint-Dié-des-Vosges', 48.2842, 6.9492, 19593, '88'],
  ['Gérardmer', 48.0708, 6.8739, 8145, '88'],
  ['Sarrebourg', 48.7353, 7.0564, 12161, '57'],
  ['Sarreguemines', 49.11, 7.07, 20783, '57'],
  ['Haguenau', 48.8156, 7.7914, 35415, '67'],
  ['Sélestat', 48.2619, 7.4489, 19332, '67'],
  ['Saint-Louis', 47.5897, 7.5603, 22229, '68'],
  ['Guebwiller', 47.9075, 7.2125, 11083, '68'],
  ['Langres', 47.8625, 5.3333, 7699, '52'],
  ['Saint-Dizier', 48.6383, 5.0833, 22928, '52'],
  ['Sedan', 49.7019, 4.9403, 16193, '08'],
  ['Charleville-Mézières', 49.7719, 4.7161, 46428, '08'],
  ['Châlons-en-Champagne', 48.9566, 4.3639, 44753, '51'],
  ['Épernay', 49.0403, 3.96, 22671, '51'],
  ['Laon', 49.5647, 3.6239, 24876, '02'],
  ['Saint-Quentin', 49.8478, 3.2864, 53816, '02'],
  ['Soissons', 49.3817, 3.3236, 28530, '02'],
  ['Beauvais', 49.4294, 2.0808, 56020, '60'],
  ['Compiègne', 49.4178, 2.8264, 40542, '60'],
  ['Creil', 49.2583, 2.4833, 35657, '60'],
  ['Pontoise', 49.0508, 2.1008, 32875, '95'],
  ['Évreux', 49.027, 1.151, 49461, '27'],
  ['Vernon', 49.0919, 1.4903, 23702, '27'],
  ['Lisieux', 49.15, 0.2333, 20318, '14'],
  ['Cherbourg-en-Cotentin', 49.6386, -1.616, 44510, '50'],
  ['Saint-Lô', 49.1164, -1.09, 19342, '50'],
  ['Granville', 48.8367, -1.5989, 12799, '50'],
  ['Fougères', 48.3528, -1.1997, 20671, '35'],
  ['Vitré', 48.1236, -1.2097, 18311, '35'],
  ['Redon', 47.6517, -2.0836, 9090, '35'],
  ['Pontivy', 48.0683, -2.9664, 14964, '56'],
  ['Lannion', 48.7322, -3.4594, 20231, '22'],
  ['Guingamp', 48.5625, -3.1514, 7044, '22'],
  ['Dinan', 48.4556, -2.0417, 14477, '22'],
  ['Morlaix', 48.5783, -3.8297, 14837, '29'],
  ['Concarneau', 47.8731, -3.9189, 19816, '29'],
  ['Douarnenez', 48.0928, -4.3303, 14036, '29'],
  ['Carhaix-Plouguer', 48.2767, -3.5733, 7326, '29'],
  ['Les Sables-d’Olonne', 46.4972, -1.7833, 44017, '85'],
  ['Fontenay-le-Comte', 46.4667, -0.8067, 13703, '85'],
  ['Bressuire', 46.8411, -0.4906, 19850, '79'],
  ['Thouars', 46.9764, -0.2153, 9360, '79'],
  ['Parthenay', 46.6486, -0.2469, 10134, '79'],
  ['Royan', 45.6281, -1.0297, 18419, '17'],
  ['Bellac', 46.1222, 1.0497, 4165, '87'],
  ['Saint-Junien', 45.8875, 0.9011, 11347, '87'],
  ['Ussel', 45.5475, 2.3092, 9466, '19'],
  ['Beaune', 47.025, 4.8397, 21031, '21'],
  ['Autun', 46.9511, 4.2986, 13132, '71'],
  ['Thiers', 45.8564, 3.5478, 11633, '63'],
  ['Riom', 45.8936, 3.1128, 18680, '63'],
  ['Brioude', 45.2942, 3.3842, 6609, '43'],
  ['Yssingeaux', 45.1428, 4.1236, 7459, '43'],
  ['Villefranche-de-Rouergue', 44.3525, 2.0372, 11651, '12'],
  ['Figeac', 44.6083, 2.0314, 9826, '46'],
  ['Villeneuve-sur-Lot', 44.4081, 0.705, 22504, '47'],
  ['Marmande', 44.5, 0.1653, 17668, '47'],
  ['Lourdes', 43.092, -0.0453, 13210, '65'],
  ['Saint-Gaudens', 43.1083, 0.7233, 11487, '31'],
  ['Muret', 43.4611, 1.3267, 25204, '31'],
  ['Pamiers', 43.1164, 1.6108, 15824, '09'],
  ['Prades', 42.6172, 2.4217, 6160, '66'],
  ['Céret', 42.4883, 2.7508, 7620, '66'],
  ['Limoux', 43.055, 2.2172, 10339, '11'],
  ['Lodève', 43.7317, 3.3194, 7539, '34'],
  ['Langogne', 44.7292, 3.8553, 2869, '48'],
  ['Annonay', 45.24, 4.67, 16297, '07'],
  ['Tournon-sur-Rhône', 45.0669, 4.8325, 10425, '07'],
  ['Die', 44.7536, 5.3703, 4664, '26'],
  ['Nyons', 44.3608, 5.1408, 6731, '26'],
  ['Forcalquier', 43.96, 5.7783, 5080, '04'],
  ['Florac-Trois-Rivières', 44.3264, 3.5931, 2120, '48'],
]

/**
 * Villes vedettes (spec) : affichées EN PRIORITÉ par rapport aux autres
 * communes proches — elles passent en premier et ne sont jamais masquées
 * par une collision de libellé (ex. Cannes avant les villages voisins).
 */
const PRIORITY_CITY_NAMES = new Set(TOP_CITIES.map(([nom]) => nom.toLowerCase()))

// ------------------------------------------------------------------
// Étiquettes de zones (régions / départements)
// Ancrage « polylabel » : le nom est posé au point intérieur le plus éloigné
// des bords, puis orienté sur l'axe principal de la zone → le nom colle à
// l'emplacement réel de la région / du département (spec).
// ------------------------------------------------------------------

type XY = { x: number; y: number }

/** Repère local métrique (degrés × cos φ) : calculs stables et sans distorsion. */
type AreaFrame = {
  ring: XY[]
  pole: XY
  toXY: (lat: number, lng: number) => XY
  toLatLng: (p: XY) => L.LatLng
}

/** Distance au carré d'un point à un segment. */
function segDistSq(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  let x = ax
  let y = ay
  let dx = bx - x
  let dy = by - y
  if (dx !== 0 || dy !== 0) {
    const t = ((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy)
    if (t > 1) {
      x = bx
      y = by
    } else if (t > 0) {
      x += dx * t
      y += dy * t
    }
  }
  dx = px - x
  dy = py - y
  return dx * dx + dy * dy
}

/** Distance signée au bord du polygone : positive à l'intérieur. */
function polygonDist(px: number, py: number, ring: XY[]): number {
  let minSq = Infinity
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]!
    const b = ring[j]!
    minSq = Math.min(minSq, segDistSq(px, py, a.x, a.y, b.x, b.y))
    if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y || 1e-12) + a.x) {
      inside = !inside
    }
  }
  return (inside ? 1 : -1) * Math.sqrt(minSq)
}

/**
 * Pôle d'inaccessibilité (algorithme « polylabel » de Mapbox) : point intérieur
 * le plus éloigné des bords. C'est l'endroit naturel d'un nom de zone.
 */
function poleOfInaccessibility(ring: XY[], precision = 0.0004): XY {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const p of ring) {
    if (p.x < minX) minX = p.x
    if (p.x > maxX) maxX = p.x
    if (p.y < minY) minY = p.y
    if (p.y > maxY) maxY = p.y
  }
  const width = maxX - minX
  const height = maxY - minY
  if (!(width > 0) || !(height > 0)) return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 }

  type Cell = { x: number; y: number; h: number; d: number; max: number }

  // File de priorité binaire (les cellules les plus prometteuses d'abord).
  const heap: Cell[] = []
  const push = (c: Cell) => {
    heap.push(c)
    let i = heap.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (heap[parent]!.max >= heap[i]!.max) break
      ;[heap[parent], heap[i]] = [heap[i]!, heap[parent]!]
      i = parent
    }
  }
  const pop = (): Cell | undefined => {
    const top = heap[0]
    const last = heap.pop()
    if (heap.length > 0 && last) {
      heap[0] = last
      let i = 0
      for (;;) {
        const l = 2 * i + 1
        const r = l + 1
        let best = i
        if (l < heap.length && heap[l]!.max > heap[best]!.max) best = l
        if (r < heap.length && heap[r]!.max > heap[best]!.max) best = r
        if (best === i) break
        ;[heap[best], heap[i]] = [heap[i]!, heap[best]!]
        i = best
      }
    }
    return top
  }

  const cellSize = Math.min(width, height)
  const half = cellSize / 2
  for (let x = minX; x < maxX; x += cellSize) {
    for (let y = minY; y < maxY; y += cellSize) {
      const cx = x + half
      const cy = y + half
      const d = polygonDist(cx, cy, ring)
      push({ x: cx, y: cy, h: half, d, max: d + half * Math.SQRT2 })
    }
  }

  let best: XY = { x: minX + width / 2, y: minY + height / 2 }
  let bestDist = polygonDist(best.x, best.y, ring)

  let cell = pop()
  while (cell) {
    if (cell.d > bestDist) {
      bestDist = cell.d
      best = { x: cell.x, y: cell.y }
    }
    if (cell.max - bestDist > precision) {
      const h = cell.h / 2
      const children: XY[] = [
        { x: cell.x - h, y: cell.y - h },
        { x: cell.x + h, y: cell.y - h },
        { x: cell.x - h, y: cell.y + h },
        { x: cell.x + h, y: cell.y + h },
      ]
      for (const c of children) {
        const d = polygonDist(c.x, c.y, ring)
        push({ x: c.x, y: c.y, h, d, max: d + h * Math.SQRT2 })
      }
    }
    cell = pop()
  }
  return best
}

/** Réduit le nombre de sommets (le pôle reste quasi identique) pour rester fluide. */
function decimate(ring: XY[], maxPoints = 420): XY[] {
  if (ring.length <= maxPoints) return ring
  const step = Math.ceil(ring.length / maxPoints)
  const out: XY[] = []
  for (let i = 0; i < ring.length; i += step) out.push(ring[i]!)
  return out
}

/** Géométrie d'ancrage d'une zone : plus grand anneau, pôle et orientation. */
function areaFrame(layer: L.Layer): AreaFrame | null {
  try {
    const poly = layer as L.Polygon
    const raw = typeof poly.getLatLngs === 'function' ? poly.getLatLngs() : null
    if (!raw || raw.length === 0) return null

    // Polygon : [[LatLng]] · MultiPolygon : [[[LatLng]]]
    const isMulti = Array.isArray((raw as unknown as unknown[][])[0]?.[0])
    const polys = isMulti ? (raw as unknown as L.LatLng[][][]) : [raw as unknown as L.LatLng[][]]

    // On garde la plus grande île / le plus grand morceau de la zone.
    let outer: L.LatLng[] | null = null
    let bestArea = -1
    for (const piece of polys) {
      const ring = piece[0]
      if (!ring || ring.length < 3) continue
      const b = L.latLngBounds(ring)
      const area = (b.getNorth() - b.getSouth()) * (b.getEast() - b.getWest())
      if (area > bestArea) {
        bestArea = area
        outer = ring
      }
    }
    if (!outer) return null

    const bb = L.latLngBounds(outer)
    const lat0 = bb.getCenter().lat
    const lng0 = bb.getCenter().lng
    const k = Math.cos((lat0 * Math.PI) / 180)
    const toXY = (lat: number, lng: number): XY => ({ x: (lng - lng0) * k, y: lat - lat0 })
    const toLatLng = (p: XY): L.LatLng => L.latLng(lat0 + p.y, lng0 + (k ? p.x / k : p.x))

    const ring = decimate(outer.map((ll) => toXY(ll.lat, ll.lng)))
    const pole = poleOfInaccessibility(ring)

    // Noms toujours HORIZONTAUX (spec : pas de nom en diagonale).
    return { ring, pole, toXY, toLatLng }
  } catch {
    return null
  }
}

/** Nom de région / de département — toujours horizontal (jamais cliquable). */
function areaLabelIcon(
  lines: string[],
  kind: 'region' | 'dept',
  fontSize: number,
  maxWidth: number,
  dx = 0,
  dy = 0,
): L.DivIcon {
  const safe = lines.map((l) => String(l).replace(/</g, '&lt;'))
  return L.divIcon({
    className: 'area-label',
    html:
      `<span class="area-name ${kind}" style="font-size:${fontSize}px;max-width:${maxWidth}px;` +
      `transform:translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))">` +
      safe.map((l) => `<span style="display:block">${l}</span>`).join('') +
      `</span>`,
    iconSize: undefined,
    iconAnchor: [0, 0],
  })
}

/**
 * Empaillage du nom en lignes ENTIÈRES (spec client) : on ne coupe jamais un
 * mot — chaque mot qui dépasse la largeur est remis entier à la ligne. Les
 * tirets sont des points de coupure naturels (le tiret reste en fin de ligne).
 */
function wrapLabelWords(name: string, fontSize: number, maxWidth: number): string[] {
  const limit = Math.max(8, Math.floor(maxWidth / (fontSize * 0.6)))
  const words: string[] = []
  for (const part of name.split(/\s+/)) {
    if (part.includes('-')) {
      const segs = part.split('-')
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i] ?? ''
        if (!seg) continue
        words.push(i < segs.length - 1 ? `${seg}-` : seg)
      }
    } else if (part) {
      words.push(part)
    }
  }
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w
    if (next.length <= limit || !cur) cur = next
    else {
      lines.push(cur)
      cur = w
    }
  }
  if (cur) lines.push(cur)
  return lines
}

/** Aire approximative d'une zone en unités XY (pour trier les étiquettes). */
function frameArea(frame: AreaFrame): number {
  const xs = frame.ring.map((p) => p.x)
  const ys = frame.ring.map((p) => p.y)
  return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys))
}

/** Taille en pixels d'une zone au zoom courant (le nom s'adapte à SA zone). */
function areaPixelSize(map: L.Map, frame: AreaFrame): { wPx: number; hPx: number } {
  try {
    const xs = frame.ring.map((p) => p.x)
    const ys = frame.ring.map((p) => p.y)
    const c0 = map.latLngToContainerPoint(
      frame.toLatLng({ x: Math.min(...xs), y: Math.min(...ys) }),
    )
    const c1 = map.latLngToContainerPoint(
      frame.toLatLng({ x: Math.max(...xs), y: Math.max(...ys) }),
    )
    return { wPx: Math.max(30, Math.abs(c1.x - c0.x)), hPx: Math.max(26, Math.abs(c1.y - c0.y)) }
  } catch {
    return { wPx: 90, hPx: 60 } /* zoom transitoire : valeurs par défaut */
  }
}

/** Surface approximative d'une zone (les grandes zones gardent leur nom au centre). */
function featureArea(feature: GeoJSON.Feature): number {
  try {
    const b = L.geoJSON(feature).getBounds()
    return Math.abs((b.getNorth() - b.getSouth()) * (b.getEast() - b.getWest()))
  } catch {
    return 0
  }
}

/** Trie les zones de la plus grande à la plus petite avant de poser les noms. */
function sortedFeatures(
  collection: GeoJSON.FeatureCollection,
  keep: (code: string) => boolean,
): GeoJSON.FeatureCollection {
  const features = (collection.features ?? [])
    .filter((f) => keep(String(f.properties?.code ?? '')))
    .sort((a, b) => featureArea(b) - featureArea(a))
  return { type: 'FeatureCollection', features } as GeoJSON.FeatureCollection
}

type LabelRect = { x: number; y: number; w: number; h: number }

/**
 * Placeur d'étiquettes de zones : le nom reste DANS sa zone (décalages testés
 * un par un) et garde 5 px avec les autres noms. Les positions sont essayées
 * de la plus naturelle (pôle d'inaccessibilité, sans décalage) à la plus éloignée.
 */
function createLabelPlacer(map: L.Map) {
  const placed: LabelRect[] = []
  const gap = 5
  return (
    frame: AreaFrame,
    lines: string[],
    fontSize: number,
    maxWidth: number,
    /** 'box' : le nom ENTIer doit tenir dans sa zone ; 'center' : centre seul. */
    mode: 'box' | 'center' = 'center',
    /** Décalage du point d'ancrage (ajustements fins demandés par région). */
    anchorShift: { dx: number; dy: number } = { dx: 0, dy: 0 },
  ) => {
    // Centre VISUEL de la zone (centroïde) + ajustement fin éventuel.
    const p = map.latLngToContainerPoint(frame.toLatLng(interiorAnchor(frame)))
    p.x += anchorShift.dx
    p.y += anchorShift.dy
    // Largeur réaliste (0.64 px/char) : les boîtes correspondent au texte
    // réel (gras, majuscules) — moins de vrais chevauchements.
    const rawW = Math.max(...lines.map((l) => l.length)) * fontSize * 0.64
    const w = Math.min(maxWidth, Math.max(22, rawW))
    const h = lines.length * fontSize * 1.18 + 2
    // Noms toujours droits (spec) : la boîte occupée est simplement celle du texte.
    const bw = w
    const bh = h

    // Contrôles de présence DANS la zone propre du nom.
    const centerInside = (cx: number, cy: number) => {
      const ll = map.containerPointToLatLng([cx, cy])
      const local = frame.toXY(ll.lat, ll.lng)
      return polygonDist(local.x, local.y, frame.ring) > 0
    }
    // (spec client, marques rouges) le nom ENTIer — les 4 coins de sa boîte —
    // doit rester dans SA zone : jamais à cheval sur une frontière voisine.
    const boxInside = (cx: number, cy: number) => {
      const hw = bw / 2
      const hh = bh / 2
      const corners: [number, number][] = [
        [cx - hw, cy - hh],
        [cx + hw, cy - hh],
        [cx - hw, cy + hh],
        [cx + hw, cy + hh],
      ]
      for (const [x, y] of corners) {
        const ll = map.containerPointToLatLng([x, y])
        const local = frame.toXY(ll.lat, ll.lng)
        if (polygonDist(local.x, local.y, frame.ring) <= 0) return false
      }
      return true
    }

    // Décalages FINS d'abord (spec client : « de quelques pixels ») : le nom
    // reste au plus près du centre de SA zone, en s'écartant juste assez.
    const xs = [0, -w * 0.22, w * 0.22, -w * 0.45, w * 0.45, -w * 0.7, w * 0.7, -w * 0.95, w * 0.95]
    const ys = [0, -h * 0.4, h * 0.4, -h * 0.8, h * 0.8, -h * 1.3, h * 1.3, -h * 1.8, h * 1.8]
    const offsets: [number, number][] = []
    for (const dy of ys) {
      for (const dx of xs) {
        if (dx === 0 && dy === 0) offsets.push([0, 0])
        else if (dx === 0 || dy === 0) offsets.push([dx, dy])
        else offsets.push([dx, dy])
      }
    }
    offsets.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))
    // Suppression des doublons éventuels (le (0,0) est déjà en tête).
    const seen = new Set<string>()
    const unique = offsets.filter(([dx, dy]) => {
      const k = `${Math.round(dx)}:${Math.round(dy)}`
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })

    let best: { dx: number; dy: number; overlap: number } | null = null
    for (const [dx, dy] of unique) {
      // Le nom doit rester dans SA zone : entièrement en mode 'box'
      // (marques rouges), centre seul en repli (zones minuscules).
      const cx = p.x + dx
      const cy = p.y + dy
      if (mode === 'box' ? !boxInside(cx, cy) : !centerInside(cx, cy)) continue
      const r: LabelRect = { x: p.x + dx - bw / 2, y: p.y + dy - bh / 2, w: bw, h: bh }
      let overlap = 0
      for (const o of placed) {
        if (
          r.x < o.x + o.w + gap &&
          r.x + r.w + gap > o.x &&
          r.y < o.y + o.h + gap &&
          r.y + r.h + gap > o.y
        ) {
          overlap +=
            (Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x)) *
            (Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y))
        }
      }
      if (overlap <= 0) {
        placed.push(r)
        return { dx, dy, anchor: { x: p.x, y: p.y } }
      }
      // Mémorisé : le premier emplacement qui chevauche LE MOINS possible.
      if (!best || overlap < best.overlap) best = { dx, dy, overlap }
    }
    if (best) {
      placed.push({ x: p.x + best.dx - bw / 2, y: p.y + best.dy - bh / 2, w: bw, h: bh })
      return { dx: best.dx, dy: best.dy, anchor: { x: p.x, y: p.y } }
    }
    return null
  }
}

type LabelPlacer = ReturnType<typeof createLabelPlacer>

/**
 * Ajustements fins demandés par le client (spec du 26/12, valeurs en pixels
 * écran) : le nom de certaines régions se place « de N pixels » plus haut,
 * plus bas, à gauche ou à droite. Le préfixe suffit (Bourgogne-…, Auvergne-…,
 * Centre-Val de Loire).
 */
const REGION_NUDGES: [prefix: string, dx: number, dy: number][] = [
  ['Bretagne', 0, -3], // monte de 3 px (conservé)
  ['Normandie', -2, -1], // monte d'1 px (et reste décalée à gauche de 2 px)
  ['Nouvelle-Aquitaine', 4, -4], // se décale de 4 px (et monte de 4 px)
  ['Bourgogne', 1, 2], // descend de 2 px et se décale à droite de 1 px
  ['Auvergne', 2, 3], // descend de 3 px et se décale à droite de 2 px
  ['Hauts-de-France', 1, 0], // se décale à droite de 1 px
  ['Corse', 0, -2], // monte de 2 px
  ['Centre-Val de Loire', 1, 1], // se décale à droite d'1 px (descend d'1 px)
]

function regionNudge(name: string): { dx: number; dy: number } {
  for (const [prefix, dx, dy] of REGION_NUDGES) {
    if (name.startsWith(prefix)) return { dx, dy }
  }
  return { dx: 0, dy: 0 }
}

/** Centroïde d'un anneau (formule du polygone) — le centre VISUEL de la zone. */
function polygonCentroid(ring: XY[]): XY {
  let area = 0
  let cx = 0
  let cy = 0
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!
    const b = ring[(i + 1) % ring.length]!
    const cross = a.x * b.y - b.x * a.y
    area += cross
    cx += (a.x + b.x) * cross
    cy += (a.y + b.y) * cross
  }
  area /= 2
  if (Math.abs(area) < 1e-12) {
    const n = ring.length || 1
    return { x: ring.reduce((s, q) => s + q.x, 0) / n, y: ring.reduce((s, q) => s + q.y, 0) / n }
  }
  return { x: cx / (6 * area), y: cy / (6 * area) }
}

/**
 * Point d'ancrage CENTRÉ (spec client : nom centré horizontalement ET
 * verticalement par rapport à la frontière) : centroïde de la zone, corrigé
 * vers le centre de la boîte englobante puis le pôle si la forme est concave.
 */
function interiorAnchor(frame: AreaFrame): XY {
  const c = polygonCentroid(frame.ring)
  if (polygonDist(c.x, c.y, frame.ring) > 0) return c
  const xs = frame.ring.map((q) => q.x)
  const ys = frame.ring.map((q) => q.y)
  const bb = {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  }
  if (polygonDist(bb.x, bb.y, frame.ring) > 0) return bb
  return frame.pole
}

/** Une zone dont le nom doit être posé (région ou département). */
type AreaLabelItem = { frame: AreaFrame; name: string; kind: 'region' | 'dept' }

/** Géométrie d'ancrage mémorisée (le pôle ne dépend pas du zoom). */
const frameCache = new Map<string, AreaFrame>()
function cachedAreaFrame(key: string, layer: L.Layer): AreaFrame | null {
  const hit = frameCache.get(key)
  if (hit) return hit
  const frame = areaFrame(layer)
  if (frame) frameCache.set(key, frame)
  return frame
}

/**
 * Pose les noms sur le calque, pour le zoom courant : le nom est ancré au cœur
 * de sa zone puis légèrement décalé si nécessaire — mais TOUJOURS à l'intérieur
 * de sa propre zone, pour rester aligné sur son emplacement.
 * Recalculé à chaque zoom : les noms restent donc bien répartis.
 */
function placeAreaLabels(group: L.LayerGroup, map: L.Map, items: AreaLabelItem[]): void {
  group.clearLayers()
  const place: LabelPlacer = createLabelPlacer(map)
  // PETITES zones d'abord (spec client : toutes centrées, décalées de quelques
  // pixels seulement en cas de voisins) : les grands noms s'insèrent autour.
  const ordered = [...items].sort((a, b) => frameArea(a.frame) - frameArea(b.frame))
  for (const { frame, name, kind } of ordered) {
    if (kind === 'region') {
      // RÉGIONS (spec client) : nom proportionné à la taille de la zone, mots
      // entiers remis à la ligne (jamais coupés), CENTRÉ au cœur de la région
      // — et DÉCALÉ au besoin (positions essayées du centre vers l'extérieur,
      // toujours DANS la région) pour ne jamais superposer un voisin.
      const { wPx, hPx } = areaPixelSize(map, frame)
      let fontSize = Math.max(9, Math.min(13, Math.min(wPx, hPx) * 0.14))
      const maxWidth = Math.max(56, Math.min(150, wPx * 0.92))
      let lines = wrapLabelWords(name, fontSize, maxWidth)
      let height = lines.length * fontSize * 1.22
      while (height > hPx * 0.82 && fontSize > 8.5) {
        fontSize -= 0.5
        lines = wrapLabelWords(name, fontSize, maxWidth)
        height = lines.length * fontSize * 1.22
      }
      // (spec client) nom CENTRÉ au cœur de sa région (centroïde) + ajustement
      // fin demandé région par région — entier dans la zone (réduction de
      // police au besoin), repli centre seul (petites zones).
      const nudge = regionNudge(name)
      let pos = place(frame, lines, fontSize, maxWidth, 'box', nudge)
      if (!pos) {
        for (const fs of [fontSize - 0.5, fontSize - 1, fontSize - 1.5, fontSize - 2]) {
          if (fs < 8) break
          const ls = wrapLabelWords(name, fs, maxWidth)
          pos = place(frame, ls, fs, maxWidth, 'box', nudge)
          if (pos) {
            fontSize = fs
            lines = ls
            break
          }
        }
      }
      if (!pos) pos = place(frame, lines, fontSize, maxWidth, 'center', nudge)
      // Le marqueur est posé au CENTRE VISUEL (centroïde) renvoyé par le
      // placeur ; l'icône y centre le nom (+ décalage fin éventuel).
      const anchorPt = pos
        ? map.containerPointToLatLng(L.point(pos.anchor.x, pos.anchor.y))
        : frame.toLatLng(frame.pole)
      L.marker(anchorPt, {
        icon: areaLabelIcon(lines, kind, fontSize, maxWidth, pos?.dx ?? 0, pos?.dy ?? 0),
        interactive: false,
        keyboard: false,
        zIndexOffset: -200,
      }).addTo(group)
      continue
    }
    // DÉPARTEMENTS : le placeur garde les noms ENTIERS dans leurs zones
    // (marques rouges) et limite les chevauchements (vue région dense).
    const maxWidth = 84
    const sizes = [10.5, 9.5, 8.5]
    let ok = false
    for (const fontSize of sizes) {
      const pos = place(frame, wrapLabelWords(name, fontSize, maxWidth), fontSize, maxWidth, 'box')
      if (!pos) continue
      L.marker(map.containerPointToLatLng(L.point(pos.anchor.x, pos.anchor.y)), {
        icon: areaLabelIcon(
          wrapLabelWords(name, fontSize, maxWidth),
          kind,
          fontSize,
          maxWidth,
          pos.dx,
          pos.dy,
        ),
        interactive: false,
        keyboard: false,
        zIndexOffset: -200,
      }).addTo(group)
      ok = true
      break
    }
    // Repli : centre seul dans la zone (départements très petits).
    if (!ok) {
      for (const fontSize of sizes) {
        const pos = place(
          frame,
          wrapLabelWords(name, fontSize, maxWidth),
          fontSize,
          maxWidth,
          'center',
        )
        if (!pos) continue
        L.marker(map.containerPointToLatLng(L.point(pos.anchor.x, pos.anchor.y)), {
          icon: areaLabelIcon(
            wrapLabelWords(name, fontSize, maxWidth),
            kind,
            fontSize,
            maxWidth,
            pos.dx,
            pos.dy,
          ),
          interactive: false,
          keyboard: false,
          zIndexOffset: -200,
        }).addTo(group)
        ok = true
        break
      }
    }
    // Dernier recours : le nom est posé au pôle, même s'il doit légèrement
    // chevaucher — un nom de zone (ex. « Alpes-Maritimes ») n'est jamais omis.
    if (!ok) {
      const fontSize = sizes[sizes.length - 1]!
      L.marker(frame.toLatLng(frame.pole), {
        icon: areaLabelIcon(
          wrapLabelWords(name, fontSize, maxWidth),
          kind,
          fontSize,
          maxWidth,
          0,
          0,
        ),
        interactive: false,
        keyboard: false,
        zIndexOffset: -200,
      }).addTo(group)
    }
  }
}

type SelectKind = 'region' | 'dept' | 'city' | 'position'

type Level = 'regions' | 'depts' | 'cities'

/** Cadre géographique simple (pas d'objet Leaflet dans l'état React). */
type Box = { south: number; west: number; north: number; east: number }

interface Commune {
  nom: string
  lat: number
  lon: number
  population: number
}

/** Rayon de la pastille (voir .city-dot dans globals.css) : centre le point sur la ville. */
const CITY_DOT_R = 3.5

/**
 * Étiquette de ville / village — ancrée EXACTEMENT sur son point géographique :
 * la pastille est centrée sur la coordonnée, le nom s'écrit à sa droite.
 */
function cityLabelIcon(name: string, selected: boolean, size: number): L.DivIcon {
  const safe = String(name).replace(/</g, '&lt;')
  return L.divIcon({
    className: selected ? 'city-outline-label is-selected' : 'city-outline-label',
    html:
      `<span class="city-shift" style="transform:translate(${-CITY_DOT_R}px,-50%)">` +
      `<span class="city-dot" aria-hidden="true"></span>` +
      `<span class="city-name${selected ? ' sel' : ''}" style="font-size:${size}px">${safe}</span>` +
      `</span>`,
    iconSize: undefined,
    iconAnchor: [0, 0],
  })
}

/** Taille du nom selon la population (villages plus petits pour en caser davantage). */
function labelSize(pop: number): number {
  if (pop >= 300000) return 15
  if (pop >= 80000) return 13
  if (pop >= 20000) return 12
  if (pop >= 2000) return 11
  return 10
}

/** Écart minimal exigé entre deux noms de villes (spec : 5 px). */
const LABEL_GAP = 5

/**
 * Placement des villes et villages (spec) :
 *  - chaque nom reste EXACTEMENT sur son point géographique (aucun décalage) ;
 *  - les plus peuplées sont placées d'abord ;
 *  - un nom qui n'a pas la place (moins de 5 px avec un autre) est simplement
 *    masqué : il apparaît dès qu'on zoome et que l'espace se libère.
 */
export type PlacedLabel = { commune: Commune }

function placeLabels(cities: Commune[], map: L.Map, pinned?: Commune | null): PlacedLabel[] {
  const bounds = map.getBounds().pad(0.08)
  const candidates = cities.filter((c) => bounds.contains([c.lat, c.lon]))
  // Ordre de priorité : les villes les plus habitées d'abord (spec),
  // et les villes vedettes (Cannes, Nice…) passent en TÊTE de liste.
  candidates.sort((a, b) => b.population - a.population)
  const isPriority = (c: Commune) => PRIORITY_CITY_NAMES.has(c.nom.toLowerCase())
  const ordered = [...candidates.filter(isPriority), ...candidates.filter((c) => !isPriority(c))]

  const placed: { x: number; y: number; w: number; h: number }[] = []
  const out: PlacedLabel[] = []

  const collides = (r: { x: number; y: number; w: number; h: number }) =>
    placed.some(
      (o) =>
        r.x < o.x + o.w + LABEL_GAP &&
        r.x + r.w + LABEL_GAP > o.x &&
        r.y < o.y + o.h + LABEL_GAP &&
        r.y + r.h + LABEL_GAP > o.y,
    )

  for (const c of ordered) {
    const p = map.latLngToContainerPoint([c.lat, c.lon])
    const size = labelSize(c.population)
    const h = size + 3
    // Pastille 7 px + 4 px d'écart + nom (voir globals.css)
    const w = Math.max(14, c.nom.length * size * 0.58) + 13
    // Boîte réelle de l'étiquette : pastille centrée sur le point, nom vers la droite.
    const rect = { x: p.x - CITY_DOT_R, y: p.y - h / 2, w, h }
    // Les villes vedettes sont exemptées de collision : leur nom reste visible.
    if (!isPriority(c) && collides(rect)) continue
    placed.push(rect)
    out.push({ commune: c })
  }

  // La ville sélectionnée reste toujours visible, même si elle chevauche.
  if (pinned && !out.some((l) => l.commune.nom === pinned.nom)) {
    out.push({ commune: pinned })
  }
  return out
}

/** Recentre la carte quand le cadre change. */
function FitBox({
  box,
  nonce,
  bottomPad = 0,
}: {
  box: Box | null
  nonce: number
  bottomPad?: number
}) {
  const map = useMap()
  const key = box ? `${box.south},${box.west},${box.north},${box.east}` : 'france'
  const prevKey = useRef<string | null>(null)
  useEffect(() => {
    // Recalage apres redimensionnement de l'encart (barre du bas qui
    // disparait sur la carte, rotation, panneaux) — sinon la carte
    // garde un ancien centre et deborde du cadre.
    map.invalidateSize({ pan: false })
    const targetChanged = prevKey.current !== key
    const animate = targetChanged && prevKey.current !== null
    try {
      const bounds = box
        ? L.latLngBounds([box.south, box.west], [box.north, box.east])
        : L.latLngBounds(FRANCE_BOUNDS as [number, number][])
      // Cadrage EXACT (demande client) : les frontières du niveau courant
      // (France / région / département) restent à 10 px du bord du cadre.
      // Sur la carte d'un département, une réserve en bas laisse la place à
      // l'encart kilomètres + Valider (la carte ne se pose pas totalement).
      // La carte est en zoomSnap=0 : le zoom fractionnaire rend la marge
      // exacte au pixel près.
      map.fitBounds(bounds, {
        paddingTopLeft: L.point(10, 10),
        paddingBottomRight: L.point(10, 10 + bottomPad),
        animate,
        duration: 0.65,
        easeLinearity: 0.22,
        noMoveStart: true,
      })
    } catch {
      /* cadre invalide : on ignore */
    }
    prevKey.current = key
    // bottomPad peut changer avec le niveau (encart bas sur les départements).
  }, [box, key, map, nonce, bottomPad])
  return null
}

/** Carte régions → départements → villes avec bouton Valider. */
export function RegionsMapInner({ onValidated }: { onValidated?: () => void } = {}) {
  const { t } = useLang()
  const mapRef = useRef<L.Map | null>(null)
  const layersRef = useRef<L.LayerGroup | null>(null)
  const cityLayerRef = useRef<L.LayerGroup | null>(null)
  const areaLabelGroupRef = useRef<L.LayerGroup | null>(null)
  const areaLabelItemsRef = useRef<AreaLabelItem[]>([])
  const [level, setLevel] = useState<Level>('regions')
  const [regionSel, setRegionSel] = useState<{ code: string; name: string } | null>(null)
  const [deptSel, setDeptSel] = useState<{ code: string; name: string } | null>(null)
  const [citySel, setCitySel] = useState<Commune | null>(null)
  const [box, setBox] = useState<Box | null>(null)
  // Bbox de la région sélectionnée : restaurée au retour « Départements »
  // (sinon la carte resterait zoomée sur le dernier département vu).
  const regionBoxRef = useRef<Box | null>(null)
  // Compteur de redimensionnement de l'encart : relance le recalage.
  const [fitNonce, setFitNonce] = useState(0)
  const mapWrapRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const el = mapWrapRef.current
    if (!el) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const observer = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(() => setFitNonce((n) => n + 1), 250)
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
    }
  }, [])
  const [geo, setGeo] = useState<{
    regions: GeoJSON.FeatureCollection | null
    depts: GeoJSON.FeatureCollection | null
  }>({ regions: null, depts: null })
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [communes, setCommunes] = useState<Commune[]>([])
  const [mapError, setMapError] = useState<string | null>(null)
  const [mapReady, setMapReady] = useState(false)
  // Retour visuel de sélection : halo discret au point cliqué + légende en bas.
  const [selection, setSelection] = useState<{
    id: number
    x: number
    y: number
    label: string
    kind: SelectKind
  } | null>(null)
  const selectTimer = useRef<number | null>(null)
  const selectSeq = useRef(0)
  const radiusLayerRef = useRef<L.LayerGroup | null>(null)

  /**
   * Nouveau retour de sélection (région → département → ville) :
   * un halo doux qui s'élargit une seule fois depuis le point cliqué, puis la
   * légende « Région · Occitanie » qui apparaît en bas de la carte.
   */
  const fireSelectFx = useCallback((label: string, kind: SelectKind, point?: L.Point) => {
    const map = mapRef.current
    const size = map?.getSize()
    const raw = point ?? (size ? L.point(size.x / 2, size.y / 2) : null)
    if (!raw || !size) return
    // Le halo reste dans le cadre, même si l'on clique tout au bord.
    const x = Math.min(Math.max(raw.x, 14), Math.max(14, size.x - 14))
    const y = Math.min(Math.max(raw.y, 14), Math.max(14, size.y - 14))
    selectSeq.current += 1
    setSelection({ id: selectSeq.current, x, y, label, kind })
    if (selectTimer.current) window.clearTimeout(selectTimer.current)
    selectTimer.current = window.setTimeout(() => setSelection(null), 2350)
  }, [])

  // Animation de confirmation après « Valider » (spec)
  const [celebrate, setCelebrate] = useState<string | null>(null)
  const celebrateTimer = useRef<number | null>(null)

  const fireCelebration = useCallback((label: string) => {
    setCelebrate(label)
    if (celebrateTimer.current) window.clearTimeout(celebrateTimer.current)
    celebrateTimer.current = window.setTimeout(() => setCelebrate(null), 2200)
  }, [])

  useEffect(
    () => () => {
      if (celebrateTimer.current) window.clearTimeout(celebrateTimer.current)
      if (selectTimer.current) window.clearTimeout(selectTimer.current)
    },
    [],
  )

  const { filter, setFilter, clear, radiusKm, setRadiusKm } = useLocationFilter()

  // Rayon mémorisé (km) relu côté client
  useEffect(() => {
    syncGeoFromStorage()
  }, [])

  // Nettoyage du calque « rayon » au démontage
  useEffect(
    () => () => {
      try {
        radiusLayerRef.current?.remove()
      } catch {
        /* déjà retiré */
      }
      radiusLayerRef.current = null
    },
    [],
  )

  // Chargement des contours
  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetch(REGIONS_URL).then((r) => (r.ok ? r.json() : null)),
      fetch(DEPTS_URL).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([regions, depts]) => {
        if (cancelled) return
        if (!regions || !depts) setError(true)
        else setGeo({ regions, depts })
        setLoading(false)
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  /** Redessine les noms de régions / départements au zoom courant. */
  const drawAreaLabels = useCallback(() => {
    const map = mapRef.current
    const group = areaLabelGroupRef.current
    if (!map || !group) return
    try {
      placeAreaLabels(group, map, areaLabelItemsRef.current)
    } catch (err) {
      console.error('[FranceMap] noms de zones', err)
    }
  }, [])

  /**
   * Dessine les villes ET villages — uniquement au niveau « département »
   * (spec : aucune ville en vue France ni en vue région).
   */
  const drawCities = useCallback(() => {
    const map = mapRef.current
    const group = cityLayerRef.current
    if (!map || !group) return
    try {
      group.clearLayers()
      if (level !== 'cities' || communes.length === 0) return
      const visible = placeLabels(communes, map, citySel)
      for (const { commune: c } of visible) {
        const m = L.marker([c.lat, c.lon], {
          icon: cityLabelIcon(c.nom, citySel?.nom === c.nom, labelSize(c.population)),
          keyboard: true,
          title: c.nom,
          alt: c.nom,
        })
        m.on('click', (e) => {
          fireSelectFx(c.nom, 'city', e.containerPoint)
          setCitySel(c)
        })
        m.addTo(group)
      }
    } catch (err) {
      console.error('[FranceMap] villes', err)
    }
  }, [communes, citySel, level, fireSelectFx])

  // Rendu des couches selon le niveau — protégé : une erreur Leaflet ne casse pas la page
  useEffect(() => {
    const map = mapRef.current
    if (!map || !geo.regions || !geo.depts) return
    try {
      if (layersRef.current) {
        layersRef.current.remove()
        layersRef.current = null
      }
      cityLayerRef.current = null
      const group = L.layerGroup().addTo(map)
      layersRef.current = group

      // Carte VIERGE : aucun fond satellite ni plan de rues, juste les contours
      // administratifs sur fond uni (spec).
      const style = (active: boolean): L.PathOptions => ({
        color: active ? '#6d28d9' : '#7c3aed',
        weight: active ? 2.5 : 1.2,
        fillColor: active ? '#ede9fe' : '#ffffff',
        fillOpacity: 1,
        dashArray: undefined,
      })

      /** Survol : la zone cliquable se teinte légèrement. */
      const hoverIn = (e: L.LeafletMouseEvent) => {
        const layer = e.target as L.Path
        layer.setStyle({ fillColor: '#ede9fe', color: '#6d28d9', weight: 2 })
        layer.bringToFront()
      }
      const hoverOut = (e: L.LeafletMouseEvent) => {
        const layer = e.target as L.Path
        layer.setStyle(style(false))
      }

      const boxOf = (layer: unknown): Box | null => {
        try {
          const b = (layer as { getBounds?: () => L.LatLngBounds }).getBounds?.()
          if (!b) return null
          return {
            south: b.getSouth(),
            west: b.getWest(),
            north: b.getNorth(),
            east: b.getEast(),
          }
        } catch {
          return null
        }
      }

      // Calque des noms de régions / départements (affichés en permanence).
      const areaLabels = L.layerGroup().addTo(group)
      const areaItems: AreaLabelItem[] = []

      /** Apparition en fondu décalé : les zones du nouveau niveau arrivent en cascade. */
      const fadeInShapes = (shapes: L.GeoJSON) => {
        let i = 0
        shapes.eachLayer((l) => {
          const el = (l as L.Path).getElement?.() as SVGElement | null
          if (!el) return
          el.classList.add('map-shape-in')
          el.style.animationDelay = `${Math.min(i * 16, 240)}ms`
          i += 1
        })
      }

      if (level === 'regions') {
        const regionShapes = L.geoJSON(
          sortedFeatures(geo.regions, (code) => METRO_REGIONS.has(code)),
          {
            style: () => style(false),
            onEachFeature: (feature, layer) => {
              const code = String(feature.properties?.code ?? '')
              const name = String(feature.properties?.nom ?? '')
              layer.bindTooltip(name, {
                sticky: true,
                direction: 'top',
                className: 'region-tooltip',
              })
              const frame = cachedAreaFrame(`region:${code}`, layer)
              if (frame) areaItems.push({ frame, name, kind: 'region' })
              layer.on('mouseover', hoverIn)
              layer.on('mouseout', hoverOut)
              layer.on('click', (e) => {
                fireSelectFx(name, 'region', e.containerPoint)
                setRegionSel({ code, name })
                setDeptSel(null)
                setCitySel(null)
                setLevel('depts')
                const regionBox = boxOf(layer)
                regionBoxRef.current = regionBox
                setBox(regionBox)
              })
            },
          },
        ).addTo(group)
        fadeInShapes(regionShapes)
      } else if (level === 'depts' && regionSel) {
        const deptShapes = L.geoJSON(
          sortedFeatures(geo.depts, (code) => DEPT_TO_REGION[code] === regionSel.code),
          {
            style: () => style(false),
            onEachFeature: (feature, layer) => {
              const code = String(feature.properties?.code ?? '')
              const name = String(feature.properties?.nom ?? '')
              layer.bindTooltip(name, {
                sticky: true,
                direction: 'top',
                className: 'region-tooltip',
              })
              const frame = cachedAreaFrame(`dept:${code}`, layer)
              if (frame) areaItems.push({ frame, name, kind: 'dept' })
              layer.on('mouseover', hoverIn)
              layer.on('mouseout', hoverOut)
              layer.on('click', (e) => {
                fireSelectFx(name, 'dept', e.containerPoint)
                setDeptSel({ code, name })
                setCitySel(null)
                setLevel('cities')
                // Le cadrage est assuré par <FitBox> (déclenché par le nouveau cadre).
                const b = boxOf(layer)
                setBox(b)
                setCommunes([])
                // Toutes les villes du département : liste statique + API officielle,
                // fusionnées et triées par population décroissante.
                const merged = new Map<string, Commune>()
                for (const [nom, lat, lon, pop, dep] of TOP_CITIES) {
                  if (dep === code)
                    merged.set(nom.toLowerCase(), { nom, lat, lon, population: pop })
                }
                fetch(
                  `https://geo.api.gouv.fr/departements/${code}/communes?fields=nom,centre,population`,
                )
                  .then((r) => (r.ok ? r.json() : null))
                  .then((data) =>
                    // Repli : l'ancien endpoint limité à 100 communes
                    data && Array.isArray(data)
                      ? data
                      : fetch(
                          `https://geo.api.gouv.fr/communes?codeDepartement=${code}&fields=nom,centre,population&limit=100`,
                        ).then((r) => (r.ok ? r.json() : [])),
                  )
                  .then((data: unknown) => {
                    if (Array.isArray(data)) {
                      for (const c of data) {
                        const cc = c as {
                          nom?: string
                          centre?: { coordinates?: [number, number] }
                          population?: number
                        }
                        const key = (cc.nom ?? '').toLowerCase()
                        const lon2 = cc.centre?.coordinates?.[0]
                        const lat2 = cc.centre?.coordinates?.[1]
                        if (!key || typeof lat2 !== 'number' || typeof lon2 !== 'number') continue
                        if (!merged.has(key)) {
                          merged.set(key, {
                            nom: cc.nom!,
                            lat: lat2,
                            lon: lon2,
                            population: cc.population ?? 0,
                          })
                        }
                      }
                    }
                    setCommunes([...merged.values()].sort((a, b2) => b2.population - a.population))
                  })
                  .catch(() =>
                    setCommunes([...merged.values()].sort((a, b2) => b2.population - a.population)),
                  )
              })
            },
          },
        ).addTo(group)
        fadeInShapes(deptShapes)
        // La région choisie reste VISIBLE quand on clique dessus (spec
        // client) : contour épais par-dessus ses départements. SANS son nom :
        // le titre au-dessus de la carte l'affiche déjà (spec client).
        L.geoJSON(geo.regions, {
          filter: (f) => String(f.properties?.code ?? '') === regionSel.code,
          style: () => ({
            color: '#6d28d9',
            weight: 2.6,
            opacity: 0.95,
            fill: false,
            dashArray: undefined,
          }),
          interactive: false,
        }).addTo(group)
      } else if (level === 'cities' && deptSel) {
        // Fond : le département sélectionné — son nom s'affiche aussi (spec).
        const deptBg = L.geoJSON(geo.depts, {
          filter: (f) => String(f.properties?.code ?? '') === deptSel.code,
          style: () => style(true),
          onEachFeature: (_feature, _layer) => {
            // Sans étiquette : le nom du département figure déjà dans le
            // titre au-dessus de la carte (spec client).
          },
        }).addTo(group)
        fadeInShapes(deptBg)
      }

      // Couche villes : présente à tous les niveaux, redessinée à chaque zoom
      {
        const cityGroup = L.layerGroup().addTo(group)
        cityLayerRef.current = cityGroup
      }

      // Noms de zones : calculés une première fois ici, puis replacés à chaque zoom
      areaLabelGroupRef.current = areaLabels
      areaLabelItemsRef.current = areaItems
      placeAreaLabels(areaLabels, map, areaItems)

      setMapError(null)
    } catch (err) {
      console.error('[FranceMap]', err)
      setMapError(t('map_error'))
    }

    return () => {
      try {
        layersRef.current?.remove()
        layersRef.current = null
        cityLayerRef.current = null
        areaLabelGroupRef.current = null
      } catch {
        /* déjà retiré */
      }
    }
  }, [geo, level, regionSel, deptSel, fireSelectFx])

  /**
   * Cercle du rayon de recherche (jauge « km autour d'une ville / de ma position »).
   * Dessiné autour de la ville sélectionnée ou de la position validée (GPS inclus).
   * Le rayon est lu dans le store : glisser la jauge ne recalcule pas les noms.
   */
  const drawRadius = useCallback(() => {
    const map = mapRef.current
    if (!map) return
    if (!radiusLayerRef.current) radiusLayerRef.current = L.layerGroup().addTo(map)
    const group = radiusLayerRef.current
    group.clearLayers()

    const store = useLocationFilter.getState()
    const activeFilter = store.filter
    const center =
      citySel != null
        ? { lat: citySel.lat, lon: citySel.lon }
        : activeFilter?.type === 'city'
          ? { lat: activeFilter.lat, lon: activeFilter.lon }
          : null
    if (!center) return

    try {
      L.circle([center.lat, center.lon], {
        radius: store.radiusKm * 1000,
        className: 'radius-circle',
        color: '#7c3aed',
        weight: 1.5,
        opacity: 0.85,
        dashArray: '7 7',
        fillColor: '#8b5cf6',
        fillOpacity: 0.1,
        interactive: false,
      }).addTo(group)
    } catch (err) {
      console.error('[FranceMap] rayon', err)
    }
  }, [citySel])

  // (Re)dessin des villes et des noms de zones à chaque zoom/déplacement
  useEffect(() => {
    const map = mapRef.current
    if (!map || !geo.depts) return
    drawCities()
    drawAreaLabels()
    drawRadius()
    const onChange = () => {
      drawCities()
      drawAreaLabels()
      drawRadius()
    }
    map.on('zoomend', onChange)
    map.on('moveend', onChange)
    return () => {
      map.off('zoomend', onChange)
      map.off('moveend', onChange)
    }
  }, [level, drawCities, drawAreaLabels, drawRadius, communes, geo])

  // Le cercle suit la jauge en direct (et la ville / position choisie)
  useEffect(() => {
    drawRadius()
  }, [drawRadius, radiusKm, citySel, filter, mapReady])

  const goRegions = useCallback(() => {
    setLevel('regions')
    setRegionSel(null)
    setDeptSel(null)
    setCitySel(null)
    setBox(null)
    regionBoxRef.current = null
    setCommunes([])
    // Recadrage France géré par FitBox (supprime le fitBounds manuel
    // qui décalait la carte en dessous de l'encart).
    setFitNonce((n) => n + 1)
  }, [])

  const goDepts = useCallback(() => {
    if (!regionSel) return
    setLevel('depts')
    setDeptSel(null)
    setCitySel(null)
    // Retour au niveau départements : recadrer sur la région entière
    // (sinon la vue reste sur le dernier département) et remettre la
    // bbox cohérente pour la validation.
    setBox(regionBoxRef.current)
    setCommunes([])
  }, [regionSel])

  const validate = () => {
    if (level === 'cities' && citySel) {
      setFilter({ type: 'city', name: citySel.nom, lat: citySel.lat, lon: citySel.lon })
      fireCelebration(citySel.nom)
      toast.success(t('map_validated'), `${citySel.nom} — ${t('map_validated_desc')}`)
      // Laisse le temps au toast puis on revient sur la page d'accueil.
      setTimeout(() => onValidated?.(), 750)
      return
    }
    if (!box) return
    const bbox: BBox = {
      minLat: box.south,
      maxLat: box.north,
      minLon: box.west,
      maxLon: box.east,
    }
    if (level === 'depts' && regionSel) {
      setFilter({ type: 'region', name: regionSel.name, bbox })
      // Pas de « Validé ! » éphémère ici (spec client) : la redirection vers
      // l'accueil suffit — ce retour n'est conservé que pour la ville.
      setTimeout(() => onValidated?.(), 750)
    } else if (level === 'cities' && deptSel) {
      setFilter({ type: 'dept', name: deptSel.name, bbox })
      setTimeout(() => onValidated?.(), 750)
    }
  }

  const useGps = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude
        const lon = pos.coords.longitude
        setFilter({ type: 'city', name: t('map_my_position'), lat, lon })
        fireSelectFx(t('map_my_position'), 'position')
        // On recentre la carte sur la position et on montre le rayon choisi.
        try {
          mapRef.current?.flyTo([lat, lon], Math.max(mapRef.current.getZoom(), 9), {
            duration: 0.8,
          })
        } catch {
          /* carte pas prête */
        }
      },
      () => undefined,
      { timeout: 8000 },
    )
  }

  const title =
    level === 'regions'
      ? t('map_pick_region')
      : level === 'depts'
        ? `${regionSel?.name} — ${t('map_pick_dept')}`
        : `${deptSel?.name} — ${t('map_pick_city')}`

  // Valider accessible UNIQUEMENT après le choix du département (spec client) :
  // au niveau villes, il confirme le département — ou la ville + son rayon.
  const canValidate = level === 'cities' && !!deptSel
  // Département validé (le filtre correspond au département affiché).
  const deptValidated = filter?.type === 'dept' && !!deptSel && filter.name === deptSel.name

  return (
    <div className="flex h-full min-h-0 flex-col rounded-2xl border border-border bg-card/60 p-3 sm:p-4">
      <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold text-fg-muted">
          <Crosshair className="h-4 w-4 text-primary-600" aria-hidden />
          {title}
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {level !== 'regions' && (
            <Button variant="outline" size="sm" onClick={level === 'cities' ? goDepts : goRegions}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              {level === 'cities' ? t('map_depts') : t('map_regions')}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={useGps}>
            <Crosshair className="h-3.5 w-3.5" aria-hidden /> GPS
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              clear()
              goRegions()
            }}
            aria-label={t('map_clear')}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
          </Button>
        </div>
      </div>

      <div
        ref={mapWrapRef}
        className={cn(
          'relative flex min-h-[140px] flex-1 overflow-hidden rounded-xl border border-border transition-colors sm:min-h-[200px]',
          celebrate && 'validate-flash border-success-500',
        )}
      >
        {loading && (
          <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-bg/70">
            <Loader2
              className="h-7 w-7 animate-spin text-primary-600"
              aria-label="Chargement de la carte"
            />
          </div>
        )}
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
            <p className="text-sm text-fg-muted">{t('map_load_error')}</p>
            <Button size="sm" onClick={() => window.location.reload()}>
              {t('map_retry')}
            </Button>
          </div>
        ) : (
          <MapContainer
            bounds={FRANCE_BOUNDS}
            scrollWheelZoom
            attributionControl={false}
            zoomControl={false}
            zoomSnap={0}
            className="map-blank h-full w-full"
            ref={(m) => {
              mapRef.current = m ?? null
              if (m) setMapReady(true)
            }}
          >
            {/* Carte vierge : aucun fond satellite ni plan de rues (spec) */}
            <FitBox box={box} nonce={fitNonce} bottomPad={level === 'cities' && deptSel ? 64 : 0} />
          </MapContainer>
        )}
        {mapError && (
          <div className="absolute inset-x-2 bottom-2 z-[1000] rounded-lg bg-danger-500/90 px-3 py-2 text-center text-xs font-semibold text-white">
            {mapError}
          </div>
        )}

        {/* Retour de sélection : halo doux au point cliqué. SANS bulle
            (spec client) — elle prenait trop de place au-dessus des villes. */}
        {selection && (
          <div
            key={selection.id}
            className="pointer-events-none absolute inset-0 z-[1080] overflow-hidden"
            role="status"
            aria-live="polite"
          >
            <span
              className={cn('map-halo', selection.kind)}
              style={{ left: selection.x, top: selection.y }}
              aria-hidden
            />
            <span
              className={cn('map-halo map-halo-core', selection.kind)}
              style={{ left: selection.x, top: selection.y }}
              aria-hidden
            />
          </div>
        )}

        {/* Confirmation animée du « Valider » (spec) */}
        {celebrate && (
          <div
            className="pointer-events-none absolute inset-0 z-[1100] flex items-center justify-center overflow-hidden"
            role="status"
            aria-live="polite"
          >
            <span className="validate-ripple absolute h-32 w-32 rounded-full" aria-hidden />
            <span
              className="validate-ripple absolute h-32 w-32 rounded-full [animation-delay:.35s]"
              aria-hidden
            />
            <span className="validate-badge">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/25">
                <Check className="h-4 w-4" strokeWidth={3.5} aria-hidden />
              </span>
              <span className="min-w-0 truncate">{celebrate}</span>
            </span>
          </div>
        )}

        {/* Encart km + Valider DANS la carte (spec client) : il glisse
            naturellement (fondu + translation) quand on arrive sur la carte
            du département — le cadrage garde une réserve en bas pour lui. */}
        {level === 'cities' && deptSel && !loading && !error && (
          <div className="geo-pop absolute inset-x-2 bottom-2 z-[1090] rounded-2xl border border-border bg-card/95 p-2 shadow-xl backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <Radar className="h-3.5 w-3.5 shrink-0 text-primary-600" aria-hidden />
              <span className="shrink-0 whitespace-nowrap rounded-full bg-primary-600 px-2 py-0.5 text-[11px] font-black tabular-nums text-white">
                {radiusKm} km
              </span>
              <input
                type="range"
                min={MIN_RADIUS_KM}
                max={MAX_RADIUS_KM}
                step={1}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="radius-range min-w-0 flex-1 cursor-pointer"
                aria-label={t('map_radius')}
                aria-valuetext={`${radiusKm} ${t('map_radius_unit')}`}
              />
              <Button
                size="sm"
                disabled={!canValidate}
                onClick={validate}
                className={cn(
                  'h-auto min-h-[46px] min-w-[104px] flex-1 justify-center px-5 py-2.5 shadow-lg transition-transform sm:flex-none sm:px-7',
                  celebrate &&
                    'scale-105 bg-success-600 from-success-600 via-success-600 to-success-600 shadow-glow',
                )}
              >
                <Check
                  className={cn('h-3.5 w-3.5', celebrate && 'animate-[validate-pop_.5s_ease-out]')}
                  aria-hidden
                />
                {celebrate ? t('map_validated_btn') : t('map_validate')}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Rappel du niveau + astuce : inutile sur mobile (le titre suffit). */}
      <p className="mt-1.5 hidden shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[11px] text-fg-muted sm:flex">
        <span>
          {level === 'regions'
            ? t('map_lvl_regions')
            : level === 'depts'
              ? t('map_lvl_depts')
              : t('map_lvl_cities')}
        </span>
        <span aria-hidden>·</span>
        <span>{t('map_hint')}</span>
      </p>
    </div>
  )
}
