import type { EnergyProfile } from './protocols'

/**
 * Plats de la semaine type : le coach la prépare (meal-week.ts), le client la lit dans « Mon parcours ». Les quantités sont
 * dans meal-portions.ts. Ni complément, ni promesse de résultat.
 * Nouvel ingrédient : l'ajouter à INGREDIENTS avec ses allergènes, et à NUTRITION (meal-portions.ts). Ni viande, ni poisson, ni œuf cru.
 */

/** Allergènes repérés dans chaque ingrédient, parmi les 14 à déclaration obligatoire. Dans le doute, on le signale. */
const INGREDIENTS = {
  'Abricots secs': ['sulfites'],
  Ail: [],
  Amandes: ['fruits à coque'],
  Ananas: [],
  'Aubergine': [],
  Avocat: [],
  Banane: [],
  'Beurre de cacahuète': ['arachides'],
  'Blanc de poulet': [],
  'Boulgour (poids sec)': ['gluten'],
  Brocoli: [],
  Cannelle: [],
  Carottes: [],
  'Champignons': [],
  'Chocolat noir': ['lait', 'soja', 'fruits à coque'],
  'Chou-fleur': [],
  Citron: [],
  'Compote sans sucres ajoutés': [],
  Concombre: [],
  'Petit-suisse 0 %': ['lait'],
  Courgettes: [],
  'Crème légère': ['lait'],
  Cumin: [],
  'Curry en poudre': ['moutarde', 'céleri'],
  'Dinde (escalope)': [],
  'Dos de cabillaud': ['poissons'],
  Épinards: [],
  'Escalope de poulet': [],
  Feta: ['lait'],
  'Feuilles de lasagne (poids sec)': ['gluten', 'œufs'],
  'Filet de colin': ['poissons'],
  'Filet mignon de porc': [],
  'Flocons d’avoine': ['gluten'],
  'Fromage blanc': ['lait'],
  'Fromage râpé': ['lait', 'œufs'],
  'Fruits rouges': [],
  'Galettes de blé (wraps)': ['gluten'],
  'Graines de chia': [],
  'Haricots blancs en conserve, égouttés': [],
  'Haricots rouges en conserve, égouttés': [],
  'Haricots verts': [],
  Herbes: [],
  'Huile de colza': [],
  'Huile d’olive': [],
  Kiwi: [],
  Lait: ['lait'],
  'Lait de coco': ['sulfites'],
  'Lentilles en conserve, égouttées': [],
  'Levure chimique': ['gluten'],
  Maïs: [],
  Miel: [],
  Moutarde: ['moutarde', 'sulfites'],
  Mozzarella: ['lait'],
  'Noix': ['fruits à coque'],
  Œufs: ['œufs'],
  Oignon: [],
  Orange: [],
  'Pain complet': ['gluten'],
  Paprika: [],
  'Patates douces': [],
  'Pâtes complètes (poids sec)': ['gluten'],
  'Pavé de saumon': ['poissons'],
  'Petits pois': [],
  Poire: [],
  'Pois chiches en conserve, égouttés': [],
  Poireaux: [],
  Poivrons: [],
  Pomme: [],
  'Pommes de terre': [],
  'Purée de sésame (tahini)': ['sésame'],
  'Quinoa (poids sec)': [],
  Ricotta: ['lait'],
  'Riz complet (poids sec)': [],
  'Riz basmati (poids sec)': [],
  Salade: [],
  'Sardines en conserve, égouttées': ['poissons'],
  'Sauce soja': ['soja', 'gluten'],
  'Semoule complète (poids sec)': ['gluten'],
  'Steak haché 5 %': [],
  'Tofu ferme': ['soja'],
  Tomates: [],
  'Tomates concassées en conserve': [],
  'Vinaigre': ['sulfites'],
  'Yaourt nature': ['lait'],
} as const satisfies Record<string, readonly string[]>

type IngredientName = keyof typeof INGREDIENTS

export type MealGoal = 'perte' | 'maintien' | 'masse'

export const MEAL_GOALS: Record<MealGoal, string> = { perte: 'Perte de poids', maintien: 'Maintien', masse: 'Prise de masse' }

/** Sert à varier la semaine : déjeuner et dîner de familles différentes. */
type Family = 'matin' | 'collation' | 'volaille' | 'viande' | 'poisson blanc' | 'poisson gras' | 'œufs' | 'légumes secs' | 'tofu et fromage'

export interface Recipe {
  /** Enregistré dans la semaine des clients : ne jamais le changer, ni le donner à un autre plat. */
  id: string
  title: string
  family: Family
  time: string
  /** Ingrédient, quantité en perte de poids, quantité en prise de masse si elle change. Pour 1 adulte. */
  ingredients: readonly (readonly [IngredientName, string, string?])[]
  steps: readonly string[]
}

const VOLAILLE = 'Vérifiez la cuisson : à cœur (70 °C), ni rose ni sang, jus clair.'
const VIANDE = 'Vérifiez la cuisson : à cœur (70 °C), sans partie rosée.'
const POISSON = 'Le poisson est cuit quand il est opaque et se détache facilement, jusqu’au centre.'

const BREAKFASTS: readonly Recipe[] = [
  {
    id: 'p1',
    title: 'Porridge pomme cannelle',
    family: 'matin',
    time: '10 min',
    ingredients: [['Flocons d’avoine', '50 g', '90 g'], ['Lait', '200 ml', '350 ml'], ['Pomme', '1'], ['Cannelle', '1 pincée'], ['Noix', '15 g', '30 g']],
    steps: ['Faites cuire les flocons dans le lait 5 min à feu doux en remuant.', 'Ajoutez la pomme en dés, la cannelle et les noix.'],
  },
  {
    id: 'p2',
    title: 'Tartines aux œufs brouillés et tomates',
    family: 'matin',
    time: '10 min',
    ingredients: [['Pain complet', '60 g', '100 g'], ['Œufs', '2', '3'], ['Tomates', '1'], ['Huile d’olive', '1 c. à café'], ['Kiwi', '1', '2']],
    steps: ['Faites cuire les œufs battus dans l’huile, à feu doux, en remuant, jusqu’à ce qu’ils soient bien pris.', 'Servez sur le pain grillé avec la tomate. Terminez par le kiwi.'],
  },
  {
    id: 'p3',
    title: 'Avoine de la veille aux fruits rouges',
    family: 'matin',
    time: '5 min + une nuit au réfrigérateur',
    ingredients: [['Flocons d’avoine', '50 g', '80 g'], ['Lait', '100 ml', '200 ml'], ['Fromage blanc', '100 g', '150 g'], ['Graines de chia', '1 c. à café'], ['Fruits rouges', '100 g']],
    steps: ['Mélangez les flocons, le lait, le fromage blanc et les graines dans un bocal.', 'Laissez une nuit au réfrigérateur. Ajoutez les fruits au moment de manger.', 'Si les fruits rouges sont surgelés, faites-les bouillir 1 min puis refroidir avant de les ajouter.'],
  },
  {
    id: 'p4',
    title: 'Bowl cake pomme cannelle',
    family: 'matin',
    time: '8 min',
    ingredients: [['Flocons d’avoine', '50 g', '80 g'], ['Œufs', '1', '2'], ['Lait', '3 c. à soupe', '5 c. à soupe'], ['Pomme', '1'], ['Levure chimique', '1/2 c. à café'], ['Cannelle', '1 pincée'], ['Yaourt nature', '125 g']],
    steps: ['Mélangez tout, sauf le yaourt, dans un grand bol, avec la pomme râpée.', 'Faites cuire 2 à 4 min au micro-ondes : le centre doit être bien pris, sans partie liquide.', 'Servez avec le yaourt.'],
  },
  {
    id: 'p5',
    title: 'Tartines ricotta et poire',
    family: 'matin',
    time: '5 min',
    ingredients: [['Pain complet', '60 g', '100 g'], ['Ricotta', '80 g', '120 g'], ['Poire', '1'], ['Amandes', '15 g', '30 g'], ['Miel', '1 c. à café']],
    steps: ['Grillez le pain et étalez la ricotta.', 'Ajoutez la poire en tranches, les amandes et le miel.'],
  },
  {
    id: 'p6',
    title: 'Fromage blanc, flocons et kiwi',
    family: 'matin',
    time: '5 min',
    ingredients: [['Fromage blanc', '200 g', '300 g'], ['Flocons d’avoine', '40 g', '80 g'], ['Kiwi', '2'], ['Noix', '15 g', '30 g']],
    steps: ['Versez le fromage blanc dans un bol.', 'Ajoutez les flocons, les kiwis en morceaux et les noix.'],
  },
  {
    id: 'p7',
    title: 'Pancakes banane avoine',
    family: 'matin',
    time: '15 min',
    ingredients: [['Flocons d’avoine', '50 g', '90 g'], ['Œufs', '1', '2'], ['Banane', '1'], ['Lait', '50 ml', '80 ml'], ['Yaourt nature', '125 g'], ['Huile de colza', '1 c. à café']],
    steps: ['Mixez les flocons, les œufs, la banane et le lait.', 'Faites cuire de petites crêpes dans l’huile, 2 à 3 min par face, jusqu’à ce que le centre soit pris.', 'Servez avec le yaourt.'],
  },
  {
    id: 'p8',
    title: 'Porridge banane et chocolat noir',
    family: 'matin',
    time: '10 min',
    ingredients: [['Flocons d’avoine', '50 g', '90 g'], ['Lait', '200 ml', '350 ml'], ['Banane', '1'], ['Chocolat noir', '10 g', '20 g']],
    steps: ['Faites cuire les flocons dans le lait 5 min à feu doux.', 'Ajoutez la banane en rondelles et le chocolat en copeaux.'],
  },
  {
    id: 'p9',
    title: 'Tartines petit-suisse, concombre et œuf dur',
    family: 'matin',
    time: '15 min',
    ingredients: [['Pain complet', '60 g', '100 g'], ['Petit-suisse 0 %', '100 g', '150 g'], ['Concombre', '1/2'], ['Œufs', '1', '2'], ['Orange', '1']],
    steps: ['Faites cuire les œufs 10 min dans l’eau bouillante, puis écalez-les.', 'Garnissez le pain de petit-suisse, de concombre et d’œuf. Terminez par l’orange.'],
  },
  {
    id: 'p10',
    title: 'Omelette aux épinards et pain complet',
    family: 'matin',
    time: '10 min',
    ingredients: [['Œufs', '2', '3'], ['Épinards', '100 g'], ['Pain complet', '60 g', '100 g'], ['Huile d’olive', '1 c. à café'], ['Orange', '1']],
    steps: ['Faites tomber les épinards 2 min à la poêle dans l’huile.', 'Versez les œufs battus et laissez cuire jusqu’à ce que l’omelette soit bien prise.', 'Servez avec le pain. Terminez par l’orange.'],
  },
  {
    id: 'p11',
    title: 'Avoine de la veille chocolat et poire',
    family: 'matin',
    time: '5 min + une nuit au réfrigérateur',
    ingredients: [['Flocons d’avoine', '50 g', '80 g'], ['Lait', '150 ml', '250 ml'], ['Yaourt nature', '125 g'], ['Poire', '1'], ['Chocolat noir', '10 g', '20 g']],
    steps: ['Mélangez les flocons, le lait et le yaourt dans un bocal.', 'Laissez une nuit au réfrigérateur. Ajoutez la poire et le chocolat le matin.'],
  },
  {
    id: 'p12',
    title: 'Tartines beurre de cacahuète et banane',
    family: 'matin',
    time: '5 min',
    ingredients: [['Pain complet', '60 g', '100 g'], ['Beurre de cacahuète', '1 c. à soupe', '2 c. à soupe'], ['Banane', '1'], ['Yaourt nature', '125 g', '250 g']],
    steps: ['Grillez le pain et étalez le beurre de cacahuète.', 'Ajoutez la banane en rondelles. Servez avec le yaourt.'],
  },
  {
    id: 'p13',
    title: 'Wrap du matin à l’œuf et à l’avocat',
    family: 'matin',
    time: '10 min',
    ingredients: [['Galettes de blé (wraps)', '1', '2'], ['Œufs', '2', '3'], ['Avocat', '1/2', '1'], ['Tomates', '1'], ['Huile d’olive', '1 c. à café'], ['Pomme', '1']],
    steps: ['Faites cuire les œufs battus dans l’huile, en omelette bien prise.', 'Garnissez les galettes d’omelette, d’avocat et de tomate, puis roulez. Terminez par la pomme.'],
  },
  {
    id: 'p14',
    title: 'Yaourt, compote, flocons et amandes',
    family: 'matin',
    time: '5 min',
    ingredients: [['Yaourt nature', '250 g', '300 g'], ['Compote sans sucres ajoutés', '100 g'], ['Flocons d’avoine', '40 g', '80 g'], ['Amandes', '15 g', '30 g']],
    steps: ['Versez le yaourt et la compote dans un bol.', 'Ajoutez les flocons et les amandes.'],
  },
  {
    id: 'p15',
    title: 'Riz au lait de coco, banane et graines de chia',
    family: 'matin',
    time: '20 min',
    ingredients: [['Riz basmati (poids sec)', '50 g', '80 g'], ['Lait de coco', '50 ml', '100 ml'], ['Banane', '1'], ['Graines de chia', '1 c. à café'], ['Cannelle', '1 pincée']],
    steps: ['Faites cuire le riz dans l’eau, égouttez-le, puis laissez-le 3 min à feu doux avec le lait de coco et la cannelle.', 'Ajoutez la banane en rondelles et les graines.'],
  },
  {
    id: 'p16',
    title: 'Tofu brouillé, pommes de terre et tomate',
    family: 'matin',
    time: '25 min',
    ingredients: [['Tofu ferme', '120 g', '180 g'], ['Pommes de terre', '200 g', '350 g'], ['Tomates', '1'], ['Huile d’olive', '1 c. à café', '1 c. à soupe'], ['Kiwi', '1']],
    steps: ['Faites cuire les pommes de terre en dés 15 min à l’eau.', 'Émiettez le tofu, faites-le dorer 5 min dans l’huile avec les pommes de terre et la tomate.', 'Terminez par le kiwi.'],
  },
  {
    id: 'p17',
    title: 'Quinoa tiède pomme et cacahuète',
    family: 'matin',
    time: '20 min',
    ingredients: [['Quinoa (poids sec)', '50 g', '80 g'], ['Pomme', '1'], ['Beurre de cacahuète', '1 c. à soupe', '2 c. à soupe'], ['Cannelle', '1 pincée']],
    steps: ['Rincez puis faites cuire le quinoa.', 'Mélangez avec la pomme en dés, le beurre de cacahuète et la cannelle.'],
  },
  {
    id: 'p18',
    title: 'Tartines de houmous minute et tomate',
    family: 'matin',
    time: '10 min',
    ingredients: [['Pain complet', '60 g', '100 g'], ['Pois chiches en conserve, égouttés', '80 g', '120 g'], ['Purée de sésame (tahini)', '1 c. à café', '1 c. à soupe'], ['Citron', '1/2'], ['Tomates', '1'], ['Orange', '1']],
    steps: ['Rincez puis mixez les pois chiches avec le tahini, le citron et un peu d’eau.', 'Étalez sur le pain grillé et ajoutez la tomate. Terminez par l’orange.'],
  },
  {
    id: 'p19',
    title: 'Fromage blanc, fruits rouges, banane et amandes',
    family: 'matin',
    time: '5 min',
    ingredients: [['Fromage blanc', '250 g', '350 g'], ['Fruits rouges', '100 g'], ['Banane', '1'], ['Amandes', '20 g', '40 g'], ['Miel', '1 c. à café']],
    steps: ['Mélangez le tout dans un bol.', 'Si les fruits rouges sont surgelés, faites-les bouillir 1 min puis refroidir avant de les ajouter.'],
  },
  {
    id: 'p20',
    title: 'Omelette aux pommes de terre et orange',
    family: 'matin',
    time: '25 min',
    ingredients: [['Œufs', '2', '3'], ['Pommes de terre', '200 g', '350 g'], ['Oignon', '1/2'], ['Huile d’olive', '1 c. à café', '1 c. à soupe'], ['Orange', '1']],
    steps: ['Faites cuire les pommes de terre en dés 15 min à l’eau.', 'Faites-les dorer 5 min dans l’huile avec l’oignon, versez les œufs battus et laissez cuire jusqu’à ce que l’omelette soit bien prise.', 'Terminez par l’orange.'],
  },
  {
    id: 'p21',
    title: 'Tartines avocat et tomate, poire',
    family: 'matin',
    time: '5 min',
    ingredients: [['Pain complet', '60 g', '100 g'], ['Avocat', '1/2', '1'], ['Citron', '1/2'], ['Tomates', '1'], ['Poire', '1']],
    steps: ['Écrasez l’avocat avec le citron et étalez-le sur le pain grillé.', 'Ajoutez la tomate. Terminez par la poire.'],
  },
]

const SNACKS: readonly Recipe[] = [
  { id: 'c1', title: 'Pomme et amandes', family: 'collation', time: '2 min', ingredients: [['Pomme', '1'], ['Amandes', '20 g', '30 g'], ['Pain complet', '—', '60 g']], steps: ['À manger tel quel.'] },
  { id: 'c2', title: 'Yaourt aux fruits rouges', family: 'collation', time: '5 min', ingredients: [['Yaourt nature', '125 g', '250 g'], ['Fruits rouges', '100 g'], ['Flocons d’avoine', '—', '50 g']], steps: ['Mélangez le tout dans un bol.', 'Si les fruits rouges sont surgelés, faites-les bouillir 1 min puis refroidir avant de les ajouter.'] },
  { id: 'c3', title: 'Banane et fromage blanc', family: 'collation', time: '3 min', ingredients: [['Banane', '1'], ['Fromage blanc', '100 g', '200 g'], ['Noix', '—', '30 g']], steps: ['Coupez la banane dans le fromage blanc. Ajoutez les noix si elles sont dans votre liste.'] },
  { id: 'c4', title: 'Tartine ricotta et tomate', family: 'collation', time: '5 min', ingredients: [['Pain complet', '30 g', '80 g'], ['Ricotta', '50 g', '100 g'], ['Tomates', '1'], ['Herbes', 'à volonté']], steps: ['Étalez la ricotta sur le pain, ajoutez la tomate et les herbes.'] },
  { id: 'c5', title: 'Kiwis et noix', family: 'collation', time: '2 min', ingredients: [['Kiwi', '2'], ['Noix', '20 g', '30 g'], ['Yaourt nature', '—', '250 g']], steps: ['À manger tel quel.'] },
  { id: 'c6', title: 'Bâtonnets de carotte et houmous minute', family: 'collation', time: '10 min', ingredients: [['Carottes', '2'], ['Pois chiches en conserve, égouttés', '60 g', '100 g'], ['Purée de sésame (tahini)', '1 c. à café', '1 c. à soupe'], ['Citron', '1/2'], ['Pain complet', '—', '60 g']], steps: ['Rincez puis mixez les pois chiches avec le tahini, le citron et un peu d’eau.', 'Trempez-y les carottes coupées en bâtonnets. Servez avec le pain s’il est dans votre liste.'] },
  { id: 'c7', title: 'Poire et chocolat noir', family: 'collation', time: '2 min', ingredients: [['Poire', '1'], ['Chocolat noir', '10 g', '20 g'], ['Yaourt nature', '125 g', '250 g']], steps: ['À manger tel quel.'] },
  { id: 'c8', title: 'Compote et fromage blanc', family: 'collation', time: '3 min', ingredients: [['Compote sans sucres ajoutés', '100 g'], ['Fromage blanc', '100 g', '200 g'], ['Flocons d’avoine', '—', '50 g']], steps: ['Mélangez le tout dans un bol.'] },
  { id: 'c9', title: 'Banane glacée cacahuète et chocolat', family: 'collation', time: '10 min + 1 h au congélateur', ingredients: [['Banane', '1'], ['Beurre de cacahuète', '1 c. à café', '1 c. à soupe'], ['Chocolat noir', '10 g', '20 g']], steps: ['Coupez la banane en deux dans la longueur et étalez le beurre de cacahuète.', 'Nappez de chocolat fondu et laissez 1 h au congélateur.'] },
  { id: 'c10', title: 'Tartine au petit-suisse et concombre', family: 'collation', time: '5 min', ingredients: [['Pain complet', '30 g', '80 g'], ['Petit-suisse 0 %', '80 g', '150 g'], ['Concombre', '1/2']], steps: ['Étalez le petit-suisse sur le pain et ajoutez le concombre en tranches.'] },
  { id: 'c11', title: 'Orange et amandes', family: 'collation', time: '3 min', ingredients: [['Orange', '1'], ['Amandes', '20 g', '30 g'], ['Fromage blanc', '—', '200 g']], steps: ['À manger tel quel.'] },
  { id: 'c12', title: 'Petit-suisse et ananas', family: 'collation', time: '5 min', ingredients: [['Petit-suisse 0 %', '100 g', '200 g'], ['Ananas', '150 g'], ['Pain complet', '—', '60 g']], steps: ['Mélangez l’ananas en morceaux et le petit-suisse. Servez avec le pain s’il est dans votre liste.'] },
  { id: 'c13', title: 'Yaourt, abricots secs et noix', family: 'collation', time: '3 min', ingredients: [['Yaourt nature', '125 g', '250 g'], ['Abricots secs', '3', '6'], ['Noix', '10 g', '30 g']], steps: ['Coupez les abricots dans le yaourt et ajoutez les noix.'] },
  { id: 'c14', title: 'Pomme et beurre de cacahuète', family: 'collation', time: '3 min', ingredients: [['Pomme', '1'], ['Beurre de cacahuète', '1 c. à soupe', '2 c. à soupe'], ['Lait', '—', '250 ml']], steps: ['Coupez la pomme en quartiers et trempez-les dans le beurre de cacahuète. Servez avec le lait s’il est dans votre liste.'] },
  { id: 'c15', title: 'Banane et beurre de cacahuète', family: 'collation', time: '2 min', ingredients: [['Banane', '1'], ['Beurre de cacahuète', '1 c. à soupe', '2 c. à soupe']], steps: ['Coupez la banane et trempez-la dans le beurre de cacahuète.'] },
  { id: 'c16', title: 'Kiwis et amandes', family: 'collation', time: '2 min', ingredients: [['Kiwi', '2'], ['Amandes', '20 g', '40 g']], steps: ['À manger tel quel.'] },
  { id: 'c17', title: 'Compote, noix et abricots secs', family: 'collation', time: '2 min', ingredients: [['Compote sans sucres ajoutés', '100 g', '200 g'], ['Noix', '15 g', '30 g'], ['Abricots secs', '3', '6']], steps: ['Coupez les abricots et les noix dans la compote.'] },
  { id: 'c18', title: 'Œuf dur, concombre et pain', family: 'collation', time: '15 min', ingredients: [['Œufs', '1', '2'], ['Concombre', '1/2'], ['Pain complet', '30 g', '80 g']], steps: ['Faites cuire les œufs 10 min dans l’eau bouillante, puis écalez-les. Servez avec le concombre et le pain.'] },
  { id: 'c19', title: 'Pois chiches grillés au paprika et orange', family: 'collation', time: '25 min', ingredients: [['Pois chiches en conserve, égouttés', '100 g', '150 g'], ['Huile d’olive', '1 c. à café'], ['Paprika', '1 pincée'], ['Orange', '1']], steps: ['Rincez et séchez les pois chiches, mélangez-les à l’huile et au paprika, puis passez-les 20 min au four à 200 °C.', 'Terminez par l’orange.'] },
  { id: 'c20', title: 'Poire et noix', family: 'collation', time: '2 min', ingredients: [['Poire', '1'], ['Noix', '20 g', '40 g']], steps: ['À manger tel quel.'] },
]

/** Déjeuners et dîners. Aucune charcuterie. */
const MAINS: readonly Recipe[] = [
  {
    id: 'm1',
    title: 'Poulet au curry, riz et brocoli',
    family: 'volaille',
    time: '30 min',
    ingredients: [['Blanc de poulet', '130 g', '170 g'], ['Riz basmati (poids sec)', '60 g', '110 g'], ['Brocoli', '250 g', '200 g'], ['Lait de coco', '50 ml', '100 ml'], ['Curry en poudre', '1 c. à café'], ['Huile d’olive', '1 c. à café', '1 c. à soupe']],
    steps: ['Faites cuire le riz et le brocoli.', 'Faites dorer le poulet en dés dans l’huile 8 à 10 min, puis ajoutez le curry et le lait de coco 5 min.', VOLAILLE],
  },
  {
    id: 'm2',
    title: 'Omelette aux champignons, salade et pain',
    family: 'œufs',
    time: '20 min',
    ingredients: [['Œufs', '3'], ['Champignons', '200 g', '150 g'], ['Salade', '80 g', '50 g'], ['Pain complet', '70 g', '120 g'], ['Fromage râpé', '—', '30 g'], ['Huile de colza', '1 c. à soupe', '2 c. à soupe'], ['Vinaigre', '1 c. à café']],
    steps: ['Faites revenir les champignons 6 min dans la moitié de l’huile.', 'Versez les œufs battus et laissez cuire jusqu’à ce que l’omelette soit bien prise. Ajoutez le fromage s’il est dans votre liste.', 'Servez avec la salade, assaisonnée avec le reste d’huile et le vinaigre, et le pain.'],
  },
  {
    id: 'm3',
    title: 'Chili aux haricots rouges et riz',
    family: 'légumes secs',
    time: '40 min',
    ingredients: [['Haricots rouges en conserve, égouttés', '180 g', '220 g'], ['Riz complet (poids sec)', '40 g', '90 g'], ['Tomates concassées en conserve', '200 g'], ['Poivrons', '1'], ['Oignon', '1/2'], ['Cumin', '1 c. à café'], ['Huile d’olive', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Faites cuire le riz.', 'Faites revenir l’oignon et le poivron 5 min dans l’huile, puis ajoutez les tomates, le cumin et les haricots rincés.', 'Laissez mijoter 15 min et servez avec le riz.'],
  },
  {
    id: 'm4',
    title: 'Colin au citron, pommes de terre et haricots verts',
    family: 'poisson blanc',
    time: '30 min',
    ingredients: [['Filet de colin', '140 g', '180 g'], ['Pommes de terre', '220 g', '380 g'], ['Haricots verts', '250 g', '200 g'], ['Citron', '1/2'], ['Huile d’olive', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Préchauffez le four à 180 °C. Faites cuire les pommes de terre et les haricots verts à l’eau ou à la vapeur.', 'Arrosez le poisson d’huile et de citron, puis faites-le cuire au four 12 à 15 min.', POISSON],
  },
  {
    id: 'm5',
    title: 'Pâtes bolognaise maison',
    family: 'viande',
    time: '30 min',
    ingredients: [['Steak haché 5 %', '125 g', '150 g'], ['Pâtes complètes (poids sec)', '60 g', '110 g'], ['Tomates concassées en conserve', '200 g', '150 g'], ['Carottes', '1'], ['Oignon', '1/2'], ['Huile d’olive', '1 c. à café', '1 c. à soupe']],
    steps: ['Faites revenir l’oignon et la carotte râpée dans l’huile, puis la viande émiettée, jusqu’à ce qu’elle soit brune partout.', 'Ajoutez les tomates et laissez mijoter 15 min. Servez avec les pâtes.', VIANDE],
  },
  {
    id: 'm6',
    title: 'Tofu sauté aux légumes et riz',
    family: 'tofu et fromage',
    time: '40 min',
    ingredients: [['Tofu ferme', '140 g', '200 g'], ['Riz complet (poids sec)', '60 g', '110 g'], ['Carottes', '1'], ['Courgettes', '1'], ['Sauce soja', '1 c. à soupe'], ['Huile de colza', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Faites cuire le riz.', 'Faites dorer le tofu en dés 6 min dans la moitié de l’huile, puis réservez-le.', 'Faites sauter les légumes en lamelles 6 min dans le reste d’huile, remettez le tofu et ajoutez la sauce soja.'],
  },
  {
    id: 'm7',
    title: 'Dinde, semoule et ratatouille',
    family: 'volaille',
    time: '35 min',
    ingredients: [['Dinde (escalope)', '130 g', '170 g'], ['Semoule complète (poids sec)', '60 g', '110 g'], ['Courgettes', '1/2'], ['Aubergine', '1/2'], ['Tomates concassées en conserve', '150 g', '100 g'], ['Huile d’olive', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Faites revenir les légumes en dés 5 min dans la moitié de l’huile, ajoutez les tomates et laissez mijoter 20 min.', 'Faites cuire la dinde à la poêle, dans le reste d’huile, 4 à 5 min par face. Préparez la semoule.', VOLAILLE],
  },
  {
    id: 'm8',
    title: 'Soupe de lentilles aux carottes et pain',
    family: 'légumes secs',
    time: '30 min',
    ingredients: [['Lentilles en conserve, égouttées', '180 g', '250 g'], ['Carottes', '2'], ['Poireaux', '1'], ['Cumin', '1 pincée'], ['Pain complet', '40 g', '110 g'], ['Yaourt nature', '125 g'], ['Huile d’olive', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Faites revenir le poireau et les carottes 5 min dans l’huile.', 'Couvrez d’eau, ajoutez le cumin et laissez cuire 15 min.', 'Ajoutez les lentilles rincées 5 min, mixez si vous voulez et servez avec le pain. Yaourt en dessert.'],
  },
  {
    id: 'm9',
    title: 'Saumon au four, quinoa et épinards',
    family: 'poisson gras',
    time: '25 min',
    ingredients: [['Pavé de saumon', '130 g', '160 g'], ['Quinoa (poids sec)', '60 g', '100 g'], ['Épinards', '250 g', '200 g'], ['Citron', '1/2'], ['Huile d’olive', '1 c. à café', '1 c. à soupe']],
    steps: ['Préchauffez le four à 180 °C. Rincez puis faites cuire le quinoa.', 'Faites cuire le saumon au four 15 min. Faites tomber les épinards à la poêle dans l’huile.', POISSON, 'Servez avec le citron.'],
  },
  {
    id: 'm10',
    title: 'Œufs à la tomate et aux poivrons, pain',
    family: 'œufs',
    time: '25 min',
    ingredients: [['Œufs', '2', '3'], ['Tomates concassées en conserve', '200 g'], ['Poivrons', '1'], ['Oignon', '1/2'], ['Paprika', '1 c. à café'], ['Pain complet', '70 g', '120 g'], ['Huile d’olive', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Faites revenir l’oignon et le poivron 5 min dans l’huile, ajoutez les tomates et le paprika, puis laissez mijoter 10 min.', 'Cassez les œufs dessus, couvrez et laissez cuire jusqu’à ce que le blanc et le jaune soient pris.'],
  },
  {
    id: 'm11',
    title: 'Wraps de poulet, crudités et sauce au yaourt',
    family: 'volaille',
    time: '20 min',
    ingredients: [['Escalope de poulet', '130 g', '160 g'], ['Galettes de blé (wraps)', '1', '2'], ['Salade', '80 g', '50 g'], ['Tomates', '1'], ['Concombre', '1/2'], ['Yaourt nature', '2 c. à soupe', '4 c. à soupe'], ['Huile d’olive', '1 c. à café', '1 c. à soupe']],
    steps: ['Faites cuire le poulet en lanières 8 à 10 min à la poêle dans l’huile.', VOLAILLE, 'Préparez les crudités avec une planche et un couteau propres, étalez le yaourt sur les galettes et garnissez-les.'],
  },
  {
    id: 'm12',
    title: 'Pâtes aux légumes et à la mozzarella',
    family: 'tofu et fromage',
    time: '25 min',
    ingredients: [['Mozzarella', '100 g', '125 g'], ['Pâtes complètes (poids sec)', '60 g', '110 g'], ['Courgettes', '1'], ['Tomates', '1'], ['Ail', '1 gousse'], ['Huile d’olive', '1 c. à café', '1 c. à soupe']],
    steps: ['Faites cuire les pâtes.', 'Faites revenir la courgette 8 min dans l’huile avec l’ail, ajoutez la tomate en dés 3 min.', 'Mélangez avec les pâtes et la mozzarella en morceaux.'],
  },
  {
    id: 'm13',
    title: 'Filet mignon à la moutarde, pommes de terre et carottes',
    family: 'viande',
    time: '40 min',
    ingredients: [['Filet mignon de porc', '130 g', '160 g'], ['Pommes de terre', '220 g', '380 g'], ['Carottes', '3', '2'], ['Moutarde', '1 c. à soupe'], ['Crème légère', '2 c. à soupe', '3 c. à soupe'], ['Huile de colza', '1 c. à café', '1 c. à soupe']],
    steps: ['Faites cuire les pommes de terre et les carottes 20 min à l’eau.', 'Faites cuire le porc en tranches dans l’huile, 5 min par face, puis ajoutez la moutarde et la crème.', VIANDE],
  },
  {
    id: 'm14',
    title: 'Salade tiède de pois chiches, boulgour et feta',
    family: 'légumes secs',
    time: '20 min',
    ingredients: [['Pois chiches en conserve, égouttés', '160 g', '220 g'], ['Boulgour (poids sec)', '40 g', '90 g'], ['Concombre', '1/2'], ['Tomates', '1'], ['Feta', '30 g', '50 g'], ['Citron', '1/2'], ['Huile d’olive', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Faites cuire le boulgour.', 'Mélangez avec les pois chiches rincés, les légumes en dés, la feta, le citron et l’huile.'],
  },
  {
    id: 'm15',
    title: 'Poulet rôti au paprika, patates douces et chou-fleur',
    family: 'volaille',
    time: '45 min',
    ingredients: [['Blanc de poulet', '140 g', '170 g'], ['Patates douces', '220 g', '380 g'], ['Chou-fleur', '250 g', '200 g'], ['Paprika', '1 c. à café'], ['Huile d’olive', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Préchauffez le four à 200 °C. Coupez les légumes, mélangez-les à la moitié de l’huile et enfournez 15 min.', 'Ajoutez le poulet, le reste d’huile et le paprika, puis laissez cuire encore 20 min.', VOLAILLE],
  },
  {
    id: 'm16',
    title: 'Riz sauté aux œufs et petits légumes',
    family: 'œufs',
    time: '25 min',
    ingredients: [['Œufs', '2', '3'], ['Riz basmati (poids sec)', '60 g', '110 g'], ['Petits pois', '100 g'], ['Carottes', '1'], ['Poivrons', '1/2'], ['Sauce soja', '1 c. à soupe'], ['Huile de colza', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Faites cuire le riz. S’il est préparé à l’avance, mettez-le au réfrigérateur dans les 2 h.', 'Faites sauter les légumes 8 min dans l’huile.', 'Ajoutez les œufs battus, remuez jusqu’à ce qu’ils soient bien pris, puis ajoutez le riz et la sauce soja.'],
  },
  {
    id: 'm17',
    title: 'Curry de pois chiches aux épinards',
    family: 'légumes secs',
    time: '25 min',
    ingredients: [['Pois chiches en conserve, égouttés', '180 g', '220 g'], ['Riz basmati (poids sec)', '40 g', '90 g'], ['Épinards', '200 g', '150 g'], ['Tomates concassées en conserve', '100 g'], ['Lait de coco', '50 ml', '100 ml'], ['Curry en poudre', '1 c. à café'], ['Huile d’olive', '1 c. à café', '1 c. à soupe']],
    steps: ['Faites cuire le riz.', 'Faites chauffer le curry 1 min dans l’huile, ajoutez les tomates, le lait de coco et les pois chiches rincés, 10 min.', 'Ajoutez les épinards 3 min et servez avec le riz.'],
  },
  {
    id: 'm18',
    title: 'Cabillaud, semoule et courgettes au cumin',
    family: 'poisson blanc',
    time: '25 min',
    ingredients: [['Dos de cabillaud', '140 g', '180 g'], ['Semoule complète (poids sec)', '60 g', '110 g'], ['Courgettes', '1 grande', '1'], ['Cumin', '1 pincée'], ['Citron', '1/2'], ['Huile d’olive', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Préchauffez le four à 200 °C. Faites revenir les courgettes 10 min dans l’huile avec le cumin. Préparez la semoule.', 'Faites cuire le cabillaud 10 à 12 min au four, avec le citron.', POISSON],
  },
  {
    id: 'm19',
    title: 'Steak haché, purée maison et haricots verts',
    family: 'viande',
    time: '35 min',
    ingredients: [['Steak haché 5 %', '125 g', '150 g'], ['Pommes de terre', '220 g', '380 g'], ['Haricots verts', '250 g', '200 g'], ['Lait', '50 ml', '100 ml'], ['Huile d’olive', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Faites cuire les pommes de terre 20 min à l’eau, puis écrasez-les avec le lait et l’huile.', 'Faites cuire les haricots verts, puis le steak haché 4 à 5 min par face.', VIANDE],
  },
  {
    id: 'm20',
    title: 'Curry doux de tofu, riz et brocoli',
    family: 'tofu et fromage',
    time: '25 min',
    ingredients: [['Tofu ferme', '140 g', '200 g'], ['Riz basmati (poids sec)', '60 g', '110 g'], ['Brocoli', '250 g', '200 g'], ['Lait de coco', '50 ml', '100 ml'], ['Curry en poudre', '1 c. à café'], ['Huile de colza', '1 c. à café', '1 c. à soupe']],
    steps: ['Faites cuire le riz et le brocoli.', 'Faites dorer le tofu 6 min dans l’huile, ajoutez le curry et le lait de coco, puis laissez 5 min.'],
  },
  {
    id: 'm21',
    title: 'Dinde aux champignons et pâtes',
    family: 'volaille',
    time: '30 min',
    ingredients: [['Dinde (escalope)', '130 g', '170 g'], ['Pâtes complètes (poids sec)', '60 g', '110 g'], ['Champignons', '250 g', '200 g'], ['Crème légère', '2 c. à soupe', '4 c. à soupe'], ['Huile d’olive', '1 c. à café', '1 c. à soupe']],
    steps: ['Faites cuire les pâtes.', 'Faites cuire la dinde en lanières 8 min dans l’huile, ajoutez les champignons 6 min, puis la crème.', VOLAILLE],
  },
  {
    id: 'm22',
    title: 'Haricots blancs à la tomate et courgettes',
    family: 'légumes secs',
    time: '25 min',
    ingredients: [['Haricots blancs en conserve, égouttés', '180 g', '250 g'], ['Tomates concassées en conserve', '150 g'], ['Courgettes', '1'], ['Ail', '1 gousse'], ['Pain complet', '40 g', '110 g'], ['Huile d’olive', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Faites revenir la courgette et l’ail 6 min dans l’huile.', 'Ajoutez les tomates et les haricots rincés, puis laissez mijoter 12 min. Servez avec le pain.'],
  },
  {
    id: 'm23',
    title: 'Pommes de terre, sardines et salade',
    family: 'poisson gras',
    time: '25 min',
    ingredients: [['Sardines en conserve, égouttées', '100 g', '150 g'], ['Pommes de terre', '220 g', '380 g'], ['Salade', '100 g', '50 g'], ['Tomates', '1'], ['Concombre', '1/2'], ['Moutarde', '1 c. à café'], ['Vinaigre', '1 c. à café'], ['Huile de colza', '1 c. à soupe']],
    steps: ['Faites cuire les pommes de terre 20 min à l’eau.', 'Servez-les tièdes avec les sardines, la tomate, le concombre et la salade, assaisonnés avec l’huile, la moutarde et le vinaigre.'],
  },
  {
    id: 'm24',
    title: 'Gratin d’œufs durs aux épinards',
    family: 'œufs',
    time: '40 min',
    ingredients: [['Œufs', '2', '3'], ['Épinards', '250 g', '200 g'], ['Pommes de terre', '200 g', '350 g'], ['Crème légère', '2 c. à soupe', '4 c. à soupe'], ['Fromage râpé', '20 g', '30 g']],
    steps: ['Faites cuire les pommes de terre 20 min et les œufs 10 min dans l’eau bouillante.', 'Préchauffez le four à 200 °C. Faites tomber les épinards 3 min à la poêle, puis égouttez-les.', 'Écalez les œufs, coupez œufs et pommes de terre en tranches, puis disposez-les avec les épinards, la crème et le fromage. Passez 10 min au four.'],
  },
  {
    id: 'm25',
    title: 'Bol de poulet, quinoa, avocat et maïs',
    family: 'volaille',
    time: '30 min',
    ingredients: [['Escalope de poulet', '130 g', '170 g'], ['Quinoa (poids sec)', '50 g', '90 g'], ['Avocat', '1/4', '1/2'], ['Maïs', '50 g', '80 g'], ['Tomates', '1'], ['Salade', '80 g', '50 g'], ['Citron', '1/2'], ['Huile d’olive', '1 c. à café', '1 c. à soupe']],
    steps: ['Rincez puis faites cuire le quinoa.', 'Faites cuire le poulet 5 à 6 min par face à la poêle dans l’huile.', VOLAILLE, 'Coupez les légumes avec une planche et un couteau propres, puis assemblez le bol avec le maïs et arrosez de citron.'],
  },
  {
    id: 'm26',
    title: 'Lasagnes rapides ricotta et épinards',
    family: 'tofu et fromage',
    time: '35 min',
    ingredients: [['Ricotta', '120 g', '180 g'], ['Feuilles de lasagne (poids sec)', '60 g', '110 g'], ['Épinards', '200 g', '150 g'], ['Tomates concassées en conserve', '150 g'], ['Fromage râpé', '20 g', '30 g']],
    steps: ['Préchauffez le four à 200 °C. Faites cuire les feuilles de lasagne et les épinards.', 'Alternez lasagnes, ricotta, épinards et tomates dans un petit plat. Ajoutez le fromage et passez 15 min au four.'],
  },
  {
    id: 'm27',
    title: 'Sauté de porc à l’ananas et riz',
    family: 'viande',
    time: '30 min',
    ingredients: [['Filet mignon de porc', '130 g', '160 g'], ['Riz basmati (poids sec)', '60 g', '110 g'], ['Poivrons', '1'], ['Carottes', '1'], ['Ananas', '80 g'], ['Sauce soja', '1 c. à soupe'], ['Huile de colza', '1 c. à café', '1 c. à soupe']],
    steps: ['Faites cuire le riz.', 'Faites cuire le porc en lamelles 8 min dans l’huile, ajoutez les légumes 6 min, puis l’ananas et la sauce soja 2 min.', VIANDE],
  },
  {
    id: 'm28',
    title: 'Lentilles, carottes rôties et feta',
    family: 'légumes secs',
    time: '35 min',
    ingredients: [['Lentilles en conserve, égouttées', '180 g', '250 g'], ['Carottes', '3', '2'], ['Pain complet', '40 g', '110 g'], ['Feta', '30 g', '50 g'], ['Salade', '50 g'], ['Vinaigre', '1 c. à café'], ['Huile d’olive', '1 c. à soupe', '2 c. à soupe']],
    steps: ['Préchauffez le four à 200 °C. Faites rôtir les carottes en bâtonnets 25 min avec la moitié de l’huile.', 'Mélangez avec les lentilles rincées, la salade, la feta, le reste d’huile et le vinaigre. Servez avec le pain.'],
  },
]

export const RECIPES: readonly Recipe[] = [...BREAKFASTS, ...MAINS, ...SNACKS]

/** Allergènes présents dans au moins une recette, dans l'ordre de la liste réglementaire. */
const ALLERGENS = [
  'gluten', 'œufs', 'poissons', 'arachides', 'soja', 'lait', 'fruits à coque', 'céleri', 'moutarde', 'sésame', 'sulfites',
] as const satisfies readonly (typeof INGREDIENTS)[IngredientName][number][]

export function allergensOf(names: string[]) {
  const found = new Set<string>(names.flatMap((name) => [...(INGREDIENTS[name as IngredientName] ?? [])]))
  return ALLERGENS.filter((allergen) => found.has(allergen))
}

/** Recette pour un objectif : « — » veut dire que l'ingrédient n'est pas dans cette version. */
export function recipeView(recipe: Recipe, goal: 'perte' | 'masse') {
  const ingredients = recipe.ingredients
    .map(([name, light, large]) => ({ name, quantity: goal === 'masse' ? (large ?? light) : light }))
    .filter(({ quantity }) => quantity !== '—')
  return {
    title: recipe.title,
    time: recipe.time,
    ingredients,
    steps: recipe.steps,
    allergens: allergensOf(ingredients.map(({ name }) => name)),
  }
}

export const SLOTS = ['Petit-déjeuner', 'Déjeuner', 'Collation', 'Dîner'] as const

/** Plats possibles pour chaque repas de la journée, dans l'ordre de SLOTS. */
export const SLOT_RECIPES: readonly (readonly Recipe[])[] = [BREAKFASTS, MAINS, SNACKS, MAINS]

const BY_ID = new Map(RECIPES.map((recipe) => [recipe.id, recipe]))
export const recipeById = (id: string) => BY_ID.get(id)

const MEATS: readonly IngredientName[] = ['Blanc de poulet', 'Escalope de poulet', 'Dinde (escalope)', 'Filet mignon de porc', 'Steak haché 5 %']

/** Familles d'aliments à éviter. Les autres valeurs enregistrées sont des noms d'ingrédients. */
export const AVOID_GROUPS: Record<string, string> = {
  lait: 'Lait et produits laitiers',
  gluten: 'Gluten (blé, avoine, pain)',
  œufs: 'Œufs',
  poissons: 'Poisson',
  viande: 'Viande et volaille',
  porc: 'Porc',
  arachides: 'Arachide',
  'fruits à coque': 'Fruits à coque (noix, amandes)',
  soja: 'Soja',
  sésame: 'Sésame',
  moutarde: 'Moutarde',
  céleri: 'Céleri',
  sulfites: 'Sulfites',
}

export const INGREDIENT_NAMES = (Object.keys(INGREDIENTS) as IngredientName[]).toSorted((a, b) => a.localeCompare(b, 'fr'))

/** Vrai si cet ingrédient est à éviter, par son nom ou par sa famille. */
export function isAvoided(name: string, avoid: readonly string[]): boolean {
  const allergens: readonly string[] = INGREDIENTS[name as IngredientName] ?? []
  return avoid.some(
    (item) =>
      item === name ||
      allergens.includes(item) ||
      (item === 'viande' && MEATS.includes(name as IngredientName)) ||
      (item === 'porc' && name === 'Filet mignon de porc'),
  )
}

/** Plat possible : aucun ingrédient à éviter, ni en petite ni en grande portion. */
export const isAllowed = (recipe: Recipe, avoid: readonly string[]) => !recipe.ingredients.some(([name]) => isAvoided(name, avoid))

/** Raison de ne pas proposer de semaine type, ou null. Mêmes refus côté serveur (ProgramController). */
export function exampleDayBlocker({ age, weightKg, heightCm, healthTags }: Pick<EnergyProfile, 'age' | 'weightKg' | 'heightCm' | 'healthTags'>, goal?: MealGoal): string | null {
  if (!age) return 'Renseignez l’âge dans le profil : la semaine type est réservée aux adultes.'
  if (age < 18) return 'Client mineur : pas de semaine type.'
  if (healthTags.includes('metabo')) return 'Trouble métabolique noté : l’alimentation se règle avec le médecin ou un diététicien.'
  const bmi = weightKg > 0 && heightCm > 0 ? weightKg / (heightCm / 100) ** 2 : null
  if (bmi !== null && bmi < 18.5) return 'Poids bas pour la taille : à voir d’abord avec un médecin ou un diététicien.'
  if (goal === 'perte' && bmi !== null && bmi < 20) return 'Pas de perte de poids : le poids est déjà proche du minimum conseillé.'
  return null
}
