/**
 * Zones géographiques de France — bbox précalculées depuis france-geojson
 * (version simplifiée), les MÊMES données que la carte interactive : le
 * filtre posé depuis la recherche du fil d'actualité correspond donc
 * exactement à celui posé en cliquant sur la carte.
 *
 * Généré une fois (voir PR en cours) — aucune dépendance réseau à l'exécution.
 */
import type { BBox } from '@/lib/locationFilter'

export interface FrenchZone {
  code: string
  name: string
  bbox: BBox
}

/** Les13 régions métropolitaines (nom français, bbox complète). */
export const FRENCH_REGIONS: FrenchZone[] = [
  {
    code: '84',
    name: 'Auvergne-Rhône-Alpes',
    bbox: { minLat: 44.1157, maxLat: 46.8039, minLon: 2.0629, maxLon: 7.1843 },
  },
  {
    code: '27',
    name: 'Bourgogne-Franche-Comté',
    bbox: { minLat: 46.1566, maxLat: 48.3997, minLon: 2.8488, maxLon: 7.1358 },
  },
  {
    code: '53',
    name: 'Bretagne',
    bbox: { minLat: 47.2832, maxLat: 48.8676, minLon: -5.1036, maxLon: -1.0182 },
  },
  {
    code: '24',
    name: 'Centre-Val de Loire',
    bbox: { minLat: 46.3472, maxLat: 48.9411, minLon: 0.0533, maxLon: 3.1285 },
  },
  {
    code: '94',
    name: 'Corse',
    bbox: { minLat: 41.3671, maxLat: 43.0067, minLon: 8.5518, maxLon: 9.5597 },
  },
  {
    code: '44',
    name: 'Grand Est',
    bbox: { minLat: 47.4222, maxLat: 50.1607, minLon: 3.3884, maxLon: 8.2328 },
  },
  {
    code: '32',
    name: 'Hauts-de-France',
    bbox: { minLat: 48.8394, maxLat: 51.0884, minLon: 1.3816, maxLon: 4.2557 },
  },
  {
    code: '28',
    name: 'Normandie',
    bbox: { minLat: 48.1816, maxLat: 50.0709, minLon: -1.9473, maxLon: 1.8027 },
  },
  {
    code: '75',
    name: 'Nouvelle-Aquitaine',
    bbox: { minLat: 42.7775, maxLat: 47.1758, minLon: -1.789, maxLon: 2.6108 },
  },
  {
    code: '76',
    name: 'Occitanie',
    bbox: { minLat: 42.3338, maxLat: 45.046, minLon: -0.3272, maxLon: 4.8421 },
  },
  {
    code: '52',
    name: 'Pays de la Loire',
    bbox: { minLat: 46.2666, maxLat: 48.5629, minLon: -2.5589, maxLon: 0.9138 },
  },
  {
    code: '93',
    name: "Provence-Alpes-Côte d'Azur",
    bbox: { minLat: 42.9834, maxLat: 45.1268, minLon: 4.2303, maxLon: 7.7157 },
  },
  {
    code: '11',
    name: 'Île-de-France',
    bbox: { minLat: 48.1222, maxLat: 49.2322, minLon: 1.4474, maxLon: 3.5556 },
  },
]

/** Les96 départements (code INSEE + nom, bbox complète). */
export const FRENCH_DEPTS: FrenchZone[] = [
  {
    code: '01',
    name: 'Ain',
    bbox: { minLat: 45.6133, maxLat: 46.5142, minLon: 4.7291, maxLon: 6.1697 },
  },
  {
    code: '02',
    name: 'Aisne',
    bbox: { minLat: 48.8394, maxLat: 50.0693, minLon: 2.9586, maxLon: 4.2557 },
  },
  {
    code: '03',
    name: 'Allier',
    bbox: { minLat: 45.9307, maxLat: 46.8039, minLon: 2.281, maxLon: 3.998 },
  },
  {
    code: '06',
    name: 'Alpes-Maritimes',
    bbox: { minLat: 43.4801, maxLat: 44.361, minLon: 6.6364, maxLon: 7.7157 },
  },
  {
    code: '04',
    name: 'Alpes-de-Haute-Provence',
    bbox: { minLat: 43.6683, maxLat: 44.6595, minLon: 5.4988, maxLon: 6.9623 },
  },
  {
    code: '08',
    name: 'Ardennes',
    bbox: { minLat: 49.2321, maxLat: 50.1607, minLon: 4.0314, maxLon: 5.3935 },
  },
  {
    code: '07',
    name: 'Ardèche',
    bbox: { minLat: 44.2648, maxLat: 45.3657, minLon: 3.8625, maxLon: 4.8856 },
  },
  {
    code: '09',
    name: 'Ariège',
    bbox: { minLat: 42.5724, maxLat: 43.316, minLon: 0.8261, maxLon: 2.1759 },
  },
  {
    code: '10',
    name: 'Aube',
    bbox: { minLat: 47.9241, maxLat: 48.7124, minLon: 3.3884, maxLon: 4.8621 },
  },
  {
    code: '11',
    name: 'Aude',
    bbox: { minLat: 42.6525, maxLat: 43.4535, minLon: 1.6884, maxLon: 3.2406 },
  },
  {
    code: '12',
    name: 'Aveyron',
    bbox: { minLat: 43.6921, maxLat: 44.9367, minLon: 1.8396, maxLon: 3.4499 },
  },
  {
    code: '67',
    name: 'Bas-Rhin',
    bbox: { minLat: 48.1204, maxLat: 49.0742, minLon: 6.9555, maxLon: 8.2328 },
  },
  {
    code: '13',
    name: 'Bouches-du-Rhône',
    bbox: { minLat: 43.1625, maxLat: 43.9241, minLon: 4.2303, maxLon: 5.8035 },
  },
  {
    code: '14',
    name: 'Calvados',
    bbox: { minLat: 48.7522, maxLat: 49.4299, minLon: -1.1554, maxLon: 0.4463 },
  },
  {
    code: '15',
    name: 'Cantal',
    bbox: { minLat: 44.6155, maxLat: 45.4785, minLon: 2.0629, maxLon: 3.3613 },
  },
  {
    code: '16',
    name: 'Charente',
    bbox: { minLat: 45.1916, maxLat: 46.1386, minLon: -0.46, maxLon: 0.9426 },
  },
  {
    code: '17',
    name: 'Charente-Maritime',
    bbox: { minLat: 45.0888, maxLat: 46.3658, minLon: -1.5614, maxLon: 0.0061 },
  },
  {
    code: '18',
    name: 'Cher',
    bbox: { minLat: 46.4204, maxLat: 47.6291, minLon: 1.7776, maxLon: 3.0793 },
  },
  {
    code: '19',
    name: 'Corrèze',
    bbox: { minLat: 44.9235, maxLat: 45.7551, minLon: 1.2271, maxLon: 2.5265 },
  },
  {
    code: '2A',
    name: 'Corse-du-Sud',
    bbox: { minLat: 41.3671, maxLat: 42.3814, minLon: 8.5518, maxLon: 9.408 },
  },
  {
    code: '23',
    name: 'Creuse',
    bbox: { minLat: 45.664, maxLat: 46.4548, minLon: 1.3749, maxLon: 2.6108 },
  },
  {
    code: '21',
    name: "Côte-d'Or",
    bbox: { minLat: 46.9009, maxLat: 48.0314, minLon: 4.0661, maxLon: 5.5185 },
  },
  {
    code: '22',
    name: "Côtes-d'Armor",
    bbox: { minLat: 48.0338, maxLat: 48.8676, minLon: -3.6591, maxLon: -1.911 },
  },
  {
    code: '79',
    name: 'Deux-Sèvres',
    bbox: { minLat: 45.9697, maxLat: 47.1083, minLon: -0.892, maxLon: 0.2204 },
  },
  {
    code: '24',
    name: 'Dordogne',
    bbox: { minLat: 44.5773, maxLat: 45.7146, minLon: -0.0402, maxLon: 1.4483 },
  },
  {
    code: '25',
    name: 'Doubs',
    bbox: { minLat: 46.5537, maxLat: 47.5628, minLon: 5.6987, maxLon: 7.0622 },
  },
  {
    code: '26',
    name: 'Drôme',
    bbox: { minLat: 44.1157, maxLat: 45.344, minLon: 4.6489, maxLon: 5.8271 },
  },
  {
    code: '91',
    name: 'Essonne',
    bbox: { minLat: 48.2864, maxLat: 48.7761, minLon: 1.9149, maxLon: 2.5854 },
  },
  {
    code: '27',
    name: 'Eure',
    bbox: { minLat: 48.6665, maxLat: 49.4836, minLon: 0.2972, maxLon: 1.8027 },
  },
  {
    code: '28',
    name: 'Eure-et-Loir',
    bbox: { minLat: 47.9537, maxLat: 48.9411, minLon: 0.7689, maxLon: 1.9941 },
  },
  {
    code: '29',
    name: 'Finistère',
    bbox: { minLat: 47.7626, maxLat: 48.7263, minLon: -5.1036, maxLon: -3.387 },
  },
  {
    code: '30',
    name: 'Gard',
    bbox: { minLat: 43.4602, maxLat: 44.4598, minLon: 3.264, maxLon: 4.8421 },
  },
  {
    code: '32',
    name: 'Gers',
    bbox: { minLat: 43.3109, maxLat: 44.0752, minLon: -0.2821, maxLon: 1.2013 },
  },
  {
    code: '33',
    name: 'Gironde',
    bbox: { minLat: 44.1938, maxLat: 45.5624, minLon: -1.2621, maxLon: 0.3151 },
  },
  {
    code: '68',
    name: 'Haut-Rhin',
    bbox: { minLat: 47.4222, maxLat: 48.3105, minLon: 6.8462, maxLon: 7.6221 },
  },
  {
    code: '2B',
    name: 'Haute-Corse',
    bbox: { minLat: 41.8321, maxLat: 43.0067, minLon: 8.5734, maxLon: 9.5597 },
  },
  {
    code: '31',
    name: 'Haute-Garonne',
    bbox: { minLat: 42.6899, maxLat: 43.9214, minLon: 0.442, maxLon: 2.0483 },
  },
  {
    code: '43',
    name: 'Haute-Loire',
    bbox: { minLat: 44.7439, maxLat: 45.4276, minLon: 3.0999, maxLon: 4.4896 },
  },
  {
    code: '52',
    name: 'Haute-Marne',
    bbox: { minLat: 47.5769, maxLat: 48.6885, minLon: 4.6357, maxLon: 5.8909 },
  },
  {
    code: '74',
    name: 'Haute-Savoie',
    bbox: { minLat: 45.6843, maxLat: 46.4076, minLon: 5.807, maxLon: 7.0439 },
  },
  {
    code: '70',
    name: 'Haute-Saône',
    bbox: { minLat: 47.2541, maxLat: 48.0241, minLon: 5.3732, maxLon: 6.8235 },
  },
  {
    code: '87',
    name: 'Haute-Vienne',
    bbox: { minLat: 45.4442, maxLat: 46.4001, minLon: 0.6297, maxLon: 1.9043 },
  },
  {
    code: '05',
    name: 'Hautes-Alpes',
    bbox: { minLat: 44.1865, maxLat: 45.1268, minLon: 5.4185, maxLon: 7.0771 },
  },
  {
    code: '65',
    name: 'Hautes-Pyrénées',
    bbox: { minLat: 42.6749, maxLat: 43.6063, minLon: -0.3272, maxLon: 0.6455 },
  },
  {
    code: '92',
    name: 'Hauts-de-Seine',
    bbox: { minLat: 48.7304, maxLat: 48.951, minLon: 2.1459, maxLon: 2.3364 },
  },
  {
    code: '34',
    name: 'Hérault',
    bbox: { minLat: 43.2128, maxLat: 43.972, minLon: 2.5474, maxLon: 4.1945 },
  },
  {
    code: '35',
    name: 'Ille-et-Vilaine',
    bbox: { minLat: 47.6314, maxLat: 48.6989, minLon: -2.2873, maxLon: -1.0182 },
  },
  {
    code: '36',
    name: 'Indre',
    bbox: { minLat: 46.3472, maxLat: 47.2768, minLon: 0.8675, maxLon: 2.2044 },
  },
  {
    code: '37',
    name: 'Indre-et-Loire',
    bbox: { minLat: 46.7367, maxLat: 47.7091, minLon: 0.0533, maxLon: 1.3654 },
  },
  {
    code: '38',
    name: 'Isère',
    bbox: { minLat: 44.696, maxLat: 45.8837, minLon: 4.7448, maxLon: 6.3588 },
  },
  {
    code: '39',
    name: 'Jura',
    bbox: { minLat: 46.2607, maxLat: 47.3042, minLon: 5.2552, maxLon: 6.2067 },
  },
  {
    code: '40',
    name: 'Landes',
    bbox: { minLat: 43.4915, maxLat: 44.5322, minLon: -1.5249, maxLon: 0.1367 },
  },
  {
    code: '41',
    name: 'Loir-et-Cher',
    bbox: { minLat: 47.1862, maxLat: 48.1325, minLon: 0.5805, maxLon: 2.2479 },
  },
  {
    code: '42',
    name: 'Loire',
    bbox: { minLat: 45.2348, maxLat: 46.2759, minLon: 3.6907, maxLon: 4.7587 },
  },
  {
    code: '44',
    name: 'Loire-Atlantique',
    bbox: { minLat: 46.8601, maxLat: 47.8346, minLon: -2.5589, maxLon: -0.9501 },
  },
  {
    code: '45',
    name: 'Loiret',
    bbox: { minLat: 47.483, maxLat: 48.3446, minLon: 1.513, maxLon: 3.1285 },
  },
  {
    code: '46',
    name: 'Lot',
    bbox: { minLat: 44.204, maxLat: 45.046, minLon: 0.9824, maxLon: 2.2075 },
  },
  {
    code: '47',
    name: 'Lot-et-Garonne',
    bbox: { minLat: 43.9759, maxLat: 44.7623, minLon: -0.1407, maxLon: 1.0751 },
  },
  {
    code: '48',
    name: 'Lozère',
    bbox: { minLat: 44.1138, maxLat: 44.9714, minLon: 2.9817, maxLon: 3.9982 },
  },
  {
    code: '49',
    name: 'Maine-et-Loire',
    bbox: { minLat: 46.9758, maxLat: 47.81, minLon: -1.3444, maxLon: 0.2345 },
  },
  {
    code: '50',
    name: 'Manche',
    bbox: { minLat: 48.4568, maxLat: 49.7256, minLon: -1.9473, maxLon: -0.7355 },
  },
  {
    code: '51',
    name: 'Marne',
    bbox: { minLat: 48.5161, maxLat: 49.4076, minLon: 3.3958, maxLon: 5.0379 },
  },
  {
    code: '53',
    name: 'Mayenne',
    bbox: { minLat: 47.7334, maxLat: 48.5629, minLon: -1.2383, maxLon: -0.0519 },
  },
  {
    code: '54',
    name: 'Meurthe-et-Moselle',
    bbox: { minLat: 48.3507, maxLat: 49.563, minLon: 5.4641, maxLon: 7.1232 },
  },
  {
    code: '55',
    name: 'Meuse',
    bbox: { minLat: 48.4182, maxLat: 49.6171, minLon: 4.8888, maxLon: 5.8542 },
  },
  {
    code: '56',
    name: 'Morbihan',
    bbox: { minLat: 47.2832, maxLat: 48.2033, minLon: -3.734, maxLon: -2.0358 },
  },
  {
    code: '57',
    name: 'Moselle',
    bbox: { minLat: 48.5269, maxLat: 49.51, minLon: 5.8934, maxLon: 7.64 },
  },
  {
    code: '58',
    name: 'Nièvre',
    bbox: { minLat: 46.6524, maxLat: 47.588, minLon: 2.8489, maxLon: 4.2307 },
  },
  {
    code: '59',
    name: 'Nord',
    bbox: { minLat: 49.9692, maxLat: 51.0884, minLon: 2.0677, maxLon: 4.2275 },
  },
  {
    code: '60',
    name: 'Oise',
    bbox: { minLat: 49.0607, maxLat: 49.7583, minLon: 1.6896, maxLon: 3.1626 },
  },
  {
    code: '61',
    name: 'Orne',
    bbox: { minLat: 48.1816, maxLat: 48.9726, minLon: -0.8604, maxLon: 0.9667 },
  },
  {
    code: '75',
    name: 'Paris',
    bbox: { minLat: 48.8163, maxLat: 48.902, minLon: 2.2242, maxLon: 2.4627 },
  },
  {
    code: '62',
    name: 'Pas-de-Calais',
    bbox: { minLat: 50.0357, maxLat: 51.0065, minLon: 1.5557, maxLon: 3.1884 },
  },
  {
    code: '63',
    name: 'Puy-de-Dôme',
    bbox: { minLat: 45.2871, maxLat: 46.2536, minLon: 2.388, maxLon: 3.9844 },
  },
  {
    code: '64',
    name: 'Pyrénées-Atlantiques',
    bbox: { minLat: 42.7775, maxLat: 43.5957, minLon: -1.789, maxLon: 0.0295 },
  },
  {
    code: '66',
    name: 'Pyrénées-Orientales',
    bbox: { minLat: 42.3338, maxLat: 42.9183, minLon: 1.7263, maxLon: 3.1742 },
  },
  {
    code: '69',
    name: 'Rhône',
    bbox: { minLat: 45.4542, maxLat: 46.3035, minLon: 4.2492, maxLon: 5.1594 },
  },
  {
    code: '72',
    name: 'Sarthe',
    bbox: { minLat: 47.5685, maxLat: 48.4806, minLon: -0.4479, maxLon: 0.9138 },
  },
  {
    code: '73',
    name: 'Savoie',
    bbox: { minLat: 45.0517, maxLat: 45.9385, minLon: 5.623, maxLon: 7.1843 },
  },
  {
    code: '71',
    name: 'Saône-et-Loire',
    bbox: { minLat: 46.1566, maxLat: 47.1554, minLon: 3.6294, maxLon: 5.4628 },
  },
  {
    code: '76',
    name: 'Seine-Maritime',
    bbox: { minLat: 49.2523, maxLat: 50.0709, minLon: 0.0696, maxLon: 1.7902 },
  },
  {
    code: '93',
    name: 'Seine-Saint-Denis',
    bbox: { minLat: 48.8074, maxLat: 49.0098, minLon: 2.291, maxLon: 2.5925 },
  },
  {
    code: '77',
    name: 'Seine-et-Marne',
    bbox: { minLat: 48.1222, maxLat: 49.1176, minLon: 2.4027, maxLon: 3.5556 },
  },
  {
    code: '80',
    name: 'Somme',
    bbox: { minLat: 49.5718, maxLat: 50.3619, minLon: 1.3816, maxLon: 3.1768 },
  },
  {
    code: '81',
    name: 'Tarn',
    bbox: { minLat: 43.3835, maxLat: 44.2003, minLon: 1.5392, maxLon: 2.9355 },
  },
  {
    code: '82',
    name: 'Tarn-et-Garonne',
    bbox: { minLat: 43.7708, maxLat: 44.393, minLon: 0.7384, maxLon: 1.9902 },
  },
  {
    code: '90',
    name: 'Territoire de Belfort',
    bbox: { minLat: 47.4334, maxLat: 47.8229, minLon: 6.7566, maxLon: 7.1358 },
  },
  {
    code: '95',
    name: "Val-d'Oise",
    bbox: { minLat: 48.9087, maxLat: 49.2322, minLon: 1.6088, maxLon: 2.5905 },
  },
  {
    code: '94',
    name: 'Val-de-Marne',
    bbox: { minLat: 48.6883, maxLat: 48.8614, minLon: 2.3087, maxLon: 2.607 },
  },
  {
    code: '83',
    name: 'Var',
    bbox: { minLat: 42.9834, maxLat: 43.8064, minLon: 5.656, maxLon: 6.9337 },
  },
  {
    code: '84',
    name: 'Vaucluse',
    bbox: { minLat: 43.6587, maxLat: 44.4232, minLon: 4.6492, maxLon: 5.7573 },
  },
  {
    code: '85',
    name: 'Vendée',
    bbox: { minLat: 46.2666, maxLat: 47.0847, minLon: -2.399, maxLon: -0.5378 },
  },
  {
    code: '86',
    name: 'Vienne',
    bbox: { minLat: 46.0491, maxLat: 47.1758, minLon: -0.1021, maxLon: 1.211 },
  },
  {
    code: '88',
    name: 'Vosges',
    bbox: { minLat: 47.8131, maxLat: 48.5136, minLon: 5.4087, maxLon: 7.1983 },
  },
  {
    code: '89',
    name: 'Yonne',
    bbox: { minLat: 47.3128, maxLat: 48.3997, minLon: 2.8488, maxLon: 4.3403 },
  },
  {
    code: '78',
    name: 'Yvelines',
    bbox: { minLat: 48.4398, maxLat: 49.0845, minLon: 1.4474, maxLon: 2.2266 },
  },
]
