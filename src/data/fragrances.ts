export interface BottlePose {
  x: number;
  y: number;
  s: number;
  roll: number;
  yaw: number;
  capLift: number;
  capTilt: number;
  capPitch: number;
  capShift: number;
}

export interface BottleMaterial {
  labelTitle: string;
  labelSubtitle: string;
  liquidAbsorb: [number, number, number];
  capColor: [number, number, number];
  goldColor: [number, number, number];
  labelColor: [number, number, number];
  liquidTop: number;
}

export type OlfactoryCategory = 'Oud & Amber' | 'Floral & Rose' | 'Fresh & Woody';

export type IngredientType =
  | 'iris-petal'
  | 'coffee-cinnamon'
  | 'crimson-petal'
  | 'gold-oud'
  | 'rose-petal'
  | 'gold-leaf'
  | 'birch-citrus'
  | 'saffron-amber'
  | 'oud-chips'
  | 'lavender-spice'
  | 'sapphire-zest'
  | 'pepper-violet'
  | 'apple-vanilla'
  | 'incense-amber'
  | 'pine-juniper'
  | 'citrus-drops';

export interface FragranceItem {
  id: string;
  house: string;
  name: string;
  concentration: string;
  volume: string;
  price: number;
  priceDisplay: string;
  origin: string;
  year: string;
  family: string;
  category: OlfactoryCategory;
  summary: string;
  notes: { top: string; heart: string; base: string };
  /** Unique image per perfume — never repeated across two perfumes */
  image?: string;
  /** Unique silhouette when rendering vector bottle art (no repeats) */
  silhouette?: 'iris' | 'regal' | 'arched' | 'cylinder' | 'crown';
  /** Main falling 3D ingredient animated behind this fragrance */
  ingredient: IngredientType;
  ingredientLabel: string;
  swatchHex: string;
  mistRgb: [number, number, number];
  material: BottleMaterial;
}

export const FLOWER_SHEET_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261230_123555_d93a9b86-8c36-4c06-bda9-9ffa9b3b773b.png&w=2048&q=85';

// Strictly 1-to-1 unique image assignments — ZERO duplicate URLs
export const STUDIO_IMAGES = {
  lattafa: '/src/assets/images/perfume_lattafa_khamrah_1798788192790.jpg',
  armani: '/src/assets/images/perfume_armani_rouge_1798788194146.jpg',
  shumukh: '/src/assets/images/perfume_shumukh_dubai_1798788194620.jpg',
  fredericMalle: '/src/assets/images/perfume_frederic_malle_1798788195550.jpg',
  morreale: '/src/assets/images/perfume_morreale_paris_1798788194748.jpg',
  creed: '/src/assets/images/bottle_creed_aventus_1798788738976.jpg',
  baccarat: '/src/assets/images/bottle_baccarat_rouge_1798788739495.jpg',
  tomFord: '/src/assets/images/bottle_tom_ford_oud_1798788739507.jpg',
  dior: '/src/assets/images/bottle_dior_sauvage_1798788741048.jpg',
  chanel: '/src/assets/images/bottle_chanel_bleu_1798788741007.jpg',
  ysl: '/src/assets/images/bottle_ysl_tuxedo_1798788740698.jpg',
};

export const IRIS_NOTES = [
  {
    id: 'iris-root',
    title: 'Iris root',
    body: 'Powdery and cool, aged for three years before use.',
  },
  {
    id: 'pink-pepper',
    title: 'Pink pepper',
    body: 'A quick bright spark that opens the first minute.',
  },
  {
    id: 'violet-leaf',
    title: 'Violet leaf',
    body: 'Green and watery, like stems cut early in the day.',
  },
  {
    id: 'soft-musk',
    title: 'Soft musk',
    body: 'Warm and close, the part that stays on your scarf.',
  },
];

export const FRAGRANCES: Record<string, FragranceItem> = {
  'isolvie-iris': {
    id: 'isolvie-iris',
    house: 'Isolvie',
    name: 'Iris eau de parfum',
    concentration: 'Eau de Parfum',
    volume: '100 ml',
    price: 96,
    priceDisplay: '$96',
    origin: 'Grasse, France',
    year: '2026',
    family: 'Floral Powdery',
    category: 'Floral & Rose',
    summary:
      'Cool aged iris root lifted by bright pink pepper and green violet leaf, settling into a calm second-skin musk.',
    notes: {
      top: 'Pink pepper, violet leaf',
      heart: 'Florentine iris root',
      base: 'Soft musk, pale cedar',
    },
    silhouette: 'iris',
    ingredient: 'iris-petal',
    ingredientLabel: 'Iris petals',
    swatchHex: '#b44c6e',
    mistRgb: [246, 206, 218],
    material: {
      labelTitle: 'Isolvie',
      labelSubtitle: 'Iris',
      liquidAbsorb: [0.62, 9.5, 5.4],
      capColor: [0.5, 0.0035, 0.03],
      goldColor: [0.64, 0.35, 0.12],
      labelColor: [230 / 255, 194 / 255, 158 / 255],
      liquidTop: 1.82,
    },
  },
  'lattafa-khamrah': {
    id: 'lattafa-khamrah',
    house: 'Lattafa',
    name: 'Khamrah Qahwa',
    concentration: 'Eau de Parfum',
    volume: '100 ml',
    price: 68,
    priceDisplay: '$68',
    origin: 'Dubai, UAE',
    year: '2023',
    family: 'Amber Spicy Gourmand',
    category: 'Oud & Amber',
    summary:
      'Roasted Arabica coffee wrapped in warm cinnamon bark, candied dates, and dark vanilla bean over dry cedarwood.',
    notes: {
      top: 'Cinnamon, cardamom, ginger',
      heart: 'Praline, candied fruits, white flowers',
      base: 'Vanilla, roasted coffee, tonka, benzoin',
    },
    image: STUDIO_IMAGES.lattafa,
    ingredient: 'coffee-cinnamon',
    ingredientLabel: 'Coffee beans & cinnamon',
    swatchHex: '#c8752c',
    mistRgb: [248, 214, 166],
    material: {
      labelTitle: 'Lattafa',
      labelSubtitle: 'Khamrah',
      liquidAbsorb: [0.42, 2.2, 7.6],
      capColor: [0.16, 0.06, 0.02],
      goldColor: [0.76, 0.52, 0.18],
      labelColor: [244 / 255, 214 / 255, 168 / 255],
      liquidTop: 1.82,
    },
  },
  'armani-prive': {
    id: 'armani-prive',
    house: 'Armani',
    name: 'Privé Rouge Malachite',
    concentration: 'Eau de Parfum',
    volume: '100 ml',
    price: 310,
    priceDisplay: '$310',
    origin: 'Milan, Italy',
    year: '2016',
    family: 'Amber Floral',
    category: 'Floral & Rose',
    summary:
      'Voluptuous tuberose and pink pepper warmed with amber resin and clary sage, sculpted like polished red stone.',
    notes: {
      top: 'Tuberose, pink pepper, clary sage',
      heart: 'Orange blossom, ylang-ylang, jasmine sambac',
      base: 'Amber, benzoin, cashmere wood',
    },
    image: STUDIO_IMAGES.armani,
    ingredient: 'crimson-petal',
    ingredientLabel: 'Red tuberose petals',
    swatchHex: '#b82538',
    mistRgb: [248, 196, 194],
    material: {
      labelTitle: 'Armani',
      labelSubtitle: 'Rouge Malachite',
      liquidAbsorb: [0.32, 11.2, 8.8],
      capColor: [0.42, 0.008, 0.015],
      goldColor: [0.68, 0.44, 0.17],
      labelColor: [242 / 255, 212 / 255, 178 / 255],
      liquidTop: 1.81,
    },
  },
  shumukh: {
    id: 'shumukh',
    house: 'Shumukh',
    name: 'The Spirit of Dubai',
    concentration: 'Collector Flacon · Extrait',
    volume: '50 ml',
    price: 480,
    priceDisplay: '$480',
    origin: 'Dubai, UAE',
    year: '2019',
    family: 'Royal Agarwood Oriental',
    category: 'Oud & Amber',
    summary:
      'Inspired by the singular $1.295M bespoke masterpiece uniting pure Indian agarwood, sandalwood, Turkish rose, and sacred frankincense.',
    notes: {
      top: 'Indian agarwood, Turkish rose, amber',
      heart: 'Sandalwood, pure musk, ylang-ylang',
      base: 'Frankincense, patchouli, leather, vanilla',
    },
    image: STUDIO_IMAGES.shumukh,
    ingredient: 'gold-oud',
    ingredientLabel: 'Agarwood & gold embers',
    swatchHex: '#d49a42',
    mistRgb: [252, 224, 172],
    material: {
      labelTitle: 'Shumukh',
      labelSubtitle: 'Dubai',
      liquidAbsorb: [1.15, 3.6, 8.4],
      capColor: [0.06, 0.032, 0.015],
      goldColor: [0.85, 0.62, 0.22],
      labelColor: [246 / 255, 220 / 255, 168 / 255],
      liquidTop: 1.83,
    },
  },
  'frederic-malle': {
    id: 'frederic-malle',
    house: 'Frederic Malle',
    name: 'Portrait of a Lady',
    concentration: 'Eau de Parfum',
    volume: '100 ml',
    price: 395,
    priceDisplay: '$395',
    origin: 'Paris, France',
    year: '2010',
    family: 'Chypre Rose',
    category: 'Floral & Rose',
    summary:
      'Four hundred Turkish roses per 100 ml layered with dark patchouli heart, blackcurrant, clove, and smoky incense.',
    notes: {
      top: 'Turkish rose, clove, raspberry, blackcurrant',
      heart: 'Patchouli, sandalwood, frankincense',
      base: 'Benzoin, white musk, ambergris',
    },
    image: STUDIO_IMAGES.fredericMalle,
    ingredient: 'rose-petal',
    ingredientLabel: 'Turkish rose petals',
    swatchHex: '#a32448',
    mistRgb: [248, 192, 206],
    material: {
      labelTitle: 'Frederic Malle',
      labelSubtitle: 'Portrait of a Lady',
      liquidAbsorb: [0.55, 10.4, 4.2],
      capColor: [0.032, 0.025, 0.028],
      goldColor: [0.58, 0.34, 0.14],
      labelColor: [236 / 255, 198 / 255, 164 / 255],
      liquidTop: 1.82,
    },
  },
  'morreale-paris': {
    id: 'morreale-paris',
    house: 'Morreale Paris',
    name: 'Le Monde sur Mesure',
    concentration: 'Bespoke Reserve · Extrait',
    volume: '100 ml',
    price: 1500,
    priceDisplay: '$1,500',
    origin: 'Paris, France',
    year: '2018',
    family: 'Sovereign Haute Parfumerie',
    category: 'Oud & Amber',
    summary:
      'A tribute to the sovereign bespoke creation — white Alba truffle, aged Mysore sandalwood, Damascus rose, and hand-gilded presentation.',
    notes: {
      top: 'Damascus rose, bergamot, saffron threads',
      heart: 'White truffle, Florentine orris, geranium',
      base: 'Mysore sandalwood, aged oud, sovereign amber',
    },
    image: STUDIO_IMAGES.morreale,
    ingredient: 'gold-leaf',
    ingredientLabel: '24k gold leaf',
    swatchHex: '#dfb155',
    mistRgb: [255, 236, 186],
    material: {
      labelTitle: 'Morreale',
      labelSubtitle: 'Le Monde sur Mesure',
      liquidAbsorb: [0.28, 1.35, 5.2],
      capColor: [0.74, 0.52, 0.18],
      goldColor: [0.88, 0.66, 0.28],
      labelColor: [250 / 255, 228 / 255, 184 / 255],
      liquidTop: 1.82,
    },
  },

  /* ====== 10 ADDITIONAL ICONIC LUXURY PERFUMES ====== */
  'creed-aventus': {
    id: 'creed-aventus',
    house: 'Creed',
    name: 'Aventus',
    concentration: 'Eau de Parfum',
    volume: '100 ml',
    price: 495,
    priceDisplay: '$495',
    origin: 'Paris, France',
    year: '2010',
    family: 'Chypre Fruity',
    category: 'Fresh & Woody',
    summary:
      'Crisp bergamot, blackcurrant, and smoked pineapple balanced with dry birch wood, oakmoss, and fine ambergris.',
    notes: {
      top: 'Bergamot, blackcurrant, apple, pineapple',
      heart: 'Smoked birch, patchouli, Moroccan jasmine',
      base: 'Musk, oakmoss, ambergris, vanilla',
    },
    image: STUDIO_IMAGES.creed,
    ingredient: 'birch-citrus',
    ingredientLabel: 'Smoked birch & citrus',
    swatchHex: '#d2c29d',
    mistRgb: [242, 236, 220],
    material: {
      labelTitle: 'Creed',
      labelSubtitle: 'Aventus',
      liquidAbsorb: [1.65, 1.55, 2.35],
      capColor: [0.04, 0.038, 0.04],
      goldColor: [0.72, 0.68, 0.62],
      labelColor: [242 / 255, 232 / 255, 212 / 255],
      liquidTop: 1.81,
    },
  },
  'mfk-baccarat': {
    id: 'mfk-baccarat',
    house: 'Maison Francis Kurkdjian',
    name: 'Baccarat Rouge 540',
    concentration: 'Extrait de Parfum',
    volume: '70 ml',
    price: 465,
    priceDisplay: '$465',
    origin: 'Paris, France',
    year: '2017',
    family: 'Amber Floral Woody',
    category: 'Oud & Amber',
    summary:
      'Luminous jasmine and bitter saffron suspended over crystalline ambergris and warm cedar resin with unforgettable radiance.',
    notes: {
      top: 'Bitter almond, saffron',
      heart: 'Egyptian jasmine, cedarwood',
      base: 'Ambergris, woody musk, fir resin',
    },
    image: STUDIO_IMAGES.baccarat,
    ingredient: 'saffron-amber',
    ingredientLabel: 'Saffron threads & amber',
    swatchHex: '#d9383a',
    mistRgb: [255, 208, 192],
    material: {
      labelTitle: 'Kurkdjian',
      labelSubtitle: 'Baccarat Rouge 540',
      liquidAbsorb: [0.35, 9.2, 7.2],
      capColor: [0.8, 0.56, 0.18],
      goldColor: [0.88, 0.64, 0.24],
      labelColor: [250 / 255, 226 / 255, 184 / 255],
      liquidTop: 1.82,
    },
  },
  'tom-ford-oud': {
    id: 'tom-ford-oud',
    house: 'Tom Ford',
    name: 'Oud Wood',
    concentration: 'Private Blend EDP',
    volume: '100 ml',
    price: 395,
    priceDisplay: '$395',
    origin: 'New York, USA',
    year: '2007',
    family: 'Woody Oriental',
    category: 'Oud & Amber',
    summary:
      'Smoky rare oud fused with exotic rosewood, spiced cardamom, velvety sandalwood, and dry vetiver warmth.',
    notes: {
      top: 'Rosewood, cardamom, Sichuan pepper',
      heart: 'Rare oud wood, sandalwood, vetiver',
      base: 'Tonka bean, vanilla, golden amber',
    },
    image: STUDIO_IMAGES.tomFord,
    ingredient: 'oud-chips',
    ingredientLabel: 'Aged agarwood chips',
    swatchHex: '#8d6440',
    mistRgb: [232, 212, 188],
    material: {
      labelTitle: 'Tom Ford',
      labelSubtitle: 'Oud Wood',
      liquidAbsorb: [3.2, 4.4, 6.2],
      capColor: [0.075, 0.052, 0.04],
      goldColor: [0.68, 0.48, 0.2],
      labelColor: [236 / 255, 212 / 255, 174 / 255],
      liquidTop: 1.82,
    },
  },
  'dior-sauvage-elixir': {
    id: 'dior-sauvage-elixir',
    house: 'Dior',
    name: 'Sauvage Elixir',
    concentration: 'Elixir Parfum',
    volume: '60 ml',
    price: 250,
    priceDisplay: '$250',
    origin: 'Paris, France',
    year: '2021',
    family: 'Aromatic Spicy',
    category: 'Fresh & Woody',
    summary:
      'Concentrated grapefruit, toasted nutmeg, and cinnamon layered over bespoke lavender essence and dark licorice wood.',
    notes: {
      top: 'Nutmeg, cinnamon, cardamom, grapefruit',
      heart: 'French lavender',
      base: 'Licorice, sandalwood, amber, vetiver',
    },
    image: STUDIO_IMAGES.dior,
    ingredient: 'lavender-spice',
    ingredientLabel: 'Lavender buds & spice',
    swatchHex: '#596fa8',
    mistRgb: [208, 222, 248],
    material: {
      labelTitle: 'Dior',
      labelSubtitle: 'Sauvage Elixir',
      liquidAbsorb: [5.4, 3.8, 1.9],
      capColor: [0.032, 0.045, 0.08],
      goldColor: [0.76, 0.78, 0.82],
      labelColor: [224 / 255, 232 / 255, 246 / 255],
      liquidTop: 1.82,
    },
  },
  'chanel-bleu': {
    id: 'chanel-bleu',
    house: 'Chanel',
    name: 'Bleu de Chanel Parfum',
    concentration: 'Parfum',
    volume: '100 ml',
    price: 195,
    priceDisplay: '$195',
    origin: 'Paris, France',
    year: '2018',
    family: 'Woody Aromatic',
    category: 'Fresh & Woody',
    summary:
      'Refined lemon zest and crisp mint giving way to creamy New Caledonian sandalwood, dry cedar, and warm tonka bean.',
    notes: {
      top: 'Lemon zest, bergamot, mint, artemisia',
      heart: 'Lavender, geranium, pineapple',
      base: 'New Caledonian sandalwood, cedar, amberwood',
    },
    image: STUDIO_IMAGES.chanel,
    ingredient: 'sapphire-zest',
    ingredientLabel: 'Bergamot zest & cedar',
    swatchHex: '#4f7bb8',
    mistRgb: [204, 226, 252],
    material: {
      labelTitle: 'Chanel',
      labelSubtitle: 'Bleu Parfum',
      liquidAbsorb: [6.8, 3.6, 1.1],
      capColor: [0.02, 0.032, 0.058],
      goldColor: [0.78, 0.62, 0.28],
      labelColor: [240 / 255, 224 / 255, 186 / 255],
      liquidTop: 1.82,
    },
  },
  'ysl-tuxedo': {
    id: 'ysl-tuxedo',
    house: 'Yves Saint Laurent',
    name: 'Tuxedo',
    concentration: 'Le Vestiaire EDP',
    volume: '125 ml',
    price: 310,
    priceDisplay: '$310',
    origin: 'Paris, France',
    year: '2015',
    family: 'Chypre Spicy',
    category: 'Oud & Amber',
    summary:
      'Tailored sharpness of black pepper and violet leaf resting on dark patchouli, smoky ambergris, and bourbon vanilla.',
    notes: {
      top: 'Violet leaf, coriander, bergamot',
      heart: 'Black pepper, rose, lily-of-the-valley',
      base: 'Patchouli, ambergris, bourbon vanilla',
    },
    image: STUDIO_IMAGES.ysl,
    ingredient: 'pepper-violet',
    ingredientLabel: 'Black pepper & violet leaf',
    swatchHex: '#c6823c',
    mistRgb: [246, 218, 184],
    material: {
      labelTitle: 'Saint Laurent',
      labelSubtitle: 'Tuxedo',
      liquidAbsorb: [0.55, 2.0, 5.8],
      capColor: [0.025, 0.022, 0.024],
      goldColor: [0.74, 0.54, 0.22],
      labelColor: [244 / 255, 222 / 255, 184 / 255],
      liquidTop: 1.82,
    },
  },
  'pdm-layton': {
    id: 'pdm-layton',
    house: 'Parfums de Marly',
    name: 'Layton',
    concentration: 'Eau de Parfum',
    volume: '125 ml',
    price: 365,
    priceDisplay: '$365',
    origin: 'Paris, France',
    year: '2016',
    family: 'Amber Floral',
    category: 'Floral & Rose',
    summary:
      'Crisp caramelized apple and aromatic lavender softened by noble violet, geranium, spiced cardamom, and Madagascar vanilla.',
    notes: {
      top: 'Apple, lavender, bergamot, mandarin',
      heart: 'Geranium, violet, jasmine',
      base: 'Vanilla, cardamom, sandalwood, guaiac wood',
    },
    silhouette: 'regal',
    ingredient: 'apple-vanilla',
    ingredientLabel: 'Apple blossom & vanilla',
    swatchHex: '#4f629a',
    mistRgb: [228, 224, 248],
    material: {
      labelTitle: 'De Marly',
      labelSubtitle: 'Layton',
      liquidAbsorb: [1.4, 1.9, 4.4],
      capColor: [0.08, 0.1, 0.19],
      goldColor: [0.74, 0.72, 0.7],
      labelColor: [238 / 255, 226 / 255, 210 / 255],
      liquidTop: 1.82,
    },
  },
  'amouage-interlude': {
    id: 'amouage-interlude',
    house: 'Amouage',
    name: 'Interlude Man',
    concentration: 'Eau de Parfum',
    volume: '100 ml',
    price: 385,
    priceDisplay: '$385',
    origin: 'Muscat, Oman',
    year: '2012',
    family: 'Amber Woody',
    category: 'Oud & Amber',
    summary:
      'Sacred Omani frankincense, oregano, and smoky amber resin layered over rich leather, oud smoke, and sandalwood.',
    notes: {
      top: 'Oregano, pimento berry, bergamot',
      heart: 'Incense, opoponax, amber, labdanum',
      base: 'Leather, agarwood smoke, sandalwood, patchouli',
    },
    silhouette: 'arched',
    ingredient: 'incense-amber',
    ingredientLabel: 'Frankincense & amber tears',
    swatchHex: '#70499e',
    mistRgb: [234, 214, 244],
    material: {
      labelTitle: 'Amouage',
      labelSubtitle: 'Interlude',
      liquidAbsorb: [2.2, 4.6, 2.4],
      capColor: [0.04, 0.08, 0.24],
      goldColor: [0.85, 0.62, 0.22],
      labelColor: [248 / 255, 222 / 255, 168 / 255],
      liquidTop: 1.82,
    },
  },
  'byredo-gypsy-water': {
    id: 'byredo-gypsy-water',
    house: 'Byredo',
    name: 'Gypsy Water',
    concentration: 'Eau de Parfum',
    volume: '100 ml',
    price: 295,
    priceDisplay: '$295',
    origin: 'Stockholm, Sweden',
    year: '2008',
    family: 'Woody Aromatic',
    category: 'Fresh & Woody',
    summary:
      'Fresh pine needles and wild juniper berries brightened with bergamot and softened by smoky incense and creamy sandalwood.',
    notes: {
      top: 'Bergamot, lemon, pepper, juniper berries',
      heart: 'Incense, pine needles, orris root',
      base: 'Amber, vanilla, sandalwood',
    },
    silhouette: 'cylinder',
    ingredient: 'pine-juniper',
    ingredientLabel: 'Pine needles & juniper',
    swatchHex: '#94aa8b',
    mistRgb: [238, 244, 232],
    material: {
      labelTitle: 'Byredo',
      labelSubtitle: 'Gypsy Water',
      liquidAbsorb: [0.42, 0.72, 1.45],
      capColor: [0.028, 0.028, 0.03],
      goldColor: [0.68, 0.66, 0.62],
      labelColor: [244 / 255, 232 / 255, 212 / 255],
      liquidTop: 1.82,
    },
  },
  'roja-elysium': {
    id: 'roja-elysium',
    house: 'Roja Parfums',
    name: 'Elysium Pour Homme',
    concentration: 'Parfum Cologne',
    volume: '100 ml',
    price: 420,
    priceDisplay: '$420',
    origin: 'London, UK',
    year: '2017',
    family: 'Aromatic Fougere',
    category: 'Fresh & Woody',
    summary:
      'Sparkling grapefruit, lime, and juniper lifted above pink pepper, vetiver, cedarwood, and velvety ambergris.',
    notes: {
      top: 'Grapefruit, lemon, bergamot, lime, thyme',
      heart: 'Vetiver, juniper berries, blackcurrant, rose',
      base: 'Ambergris, leather, vanilla, benzoin',
    },
    silhouette: 'crown',
    ingredient: 'citrus-drops',
    ingredientLabel: 'Grapefruit & crystal mist',
    swatchHex: '#4f9ec2',
    mistRgb: [216, 238, 252],
    material: {
      labelTitle: 'Roja',
      labelSubtitle: 'Elysium',
      liquidAbsorb: [2.8, 1.4, 0.65],
      capColor: [0.78, 0.56, 0.18],
      goldColor: [0.88, 0.66, 0.24],
      labelColor: [250 / 255, 230 / 255, 186 / 255],
      liquidTop: 1.82,
    },
  },
};

export const FRAGRANCE_LIST: FragranceItem[] = Object.values(FRAGRANCES);

export interface MorrealeVesselFinish {
  id: 'gold-armor' | 'rose-lacquer' | 'noir-obsidian';
  label: string;
  subtitle: string;
  capColor: [number, number, number];
  goldColor: [number, number, number];
  liquidAbsorb: [number, number, number];
}

export const MORREALE_FINISHES: MorrealeVesselFinish[] = [
  {
    id: 'gold-armor',
    label: 'Gold Armor',
    subtitle: '24k brushed brass silhouette with champagne extrait',
    capColor: [0.74, 0.52, 0.18],
    goldColor: [0.88, 0.66, 0.28],
    liquidAbsorb: [0.28, 1.35, 5.2],
  },
  {
    id: 'rose-lacquer',
    label: 'Rose Lacquer',
    subtitle: 'Deep crimson atelier lacquer with rose-amber nectar',
    capColor: [0.54, 0.015, 0.048],
    goldColor: [0.82, 0.54, 0.34],
    liquidAbsorb: [0.46, 7.8, 4.8],
  },
  {
    id: 'noir-obsidian',
    label: 'Noir Obsidian',
    subtitle: 'Matte onyx crown over aged sovereign oud',
    capColor: [0.028, 0.022, 0.026],
    goldColor: [0.78, 0.56, 0.24],
    liquidAbsorb: [1.3, 4.2, 8.8],
  },
];

export const SECTION_COUNT = 9;

export const NEXT_LABELS = [
  'Notes',
  'Wearing',
  'Dawn & dark',
  'Lattafa & Armani',
  'Shumukh',
  'Frederic Malle',
  'Morreale Paris',
  'Vault (16)',
  'Bottle',
];

export const SECTION_NAMES = [
  'Bottle',
  'Notes',
  'Wearing',
  'Dawn & dark',
  'Lattafa & Armani',
  'Shumukh',
  'Frederic Malle',
  'Le Monde sur Mesure',
  'Full Vault (16)',
];

export const LANDSCAPE_POSES: BottlePose[] = [
  { x: 0, y: 18, s: 184, roll: 0.13, yaw: 0.24, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 296, y: 24, s: 176, roll: 0, yaw: 0, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 216, y: 104, s: 178, roll: 0, yaw: 0, capLift: 0.8, capTilt: -0.22, capPitch: 0.3, capShift: -0.05 },
  { x: 300, y: 24, s: 164, roll: -0.13, yaw: -0.2, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: -332, y: 22, s: 172, roll: -0.08, yaw: 0.26, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 0, y: 22, s: 186, roll: 0.04, yaw: -0.14, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 312, y: 22, s: 172, roll: 0.09, yaw: -0.22, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: -316, y: 24, s: 174, roll: -0.09, yaw: 0.2, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: -468, y: 18, s: 146, roll: 0.08, yaw: 0.18, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
];

export const UPRIGHT_POSES: BottlePose[] = [
  { x: 4, y: 0, s: 82, roll: 0.13, yaw: 0.24, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 0, y: 178, s: 83, roll: 0, yaw: 0, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 8, y: -20, s: 100, roll: 0, yaw: 0, capLift: 0.8, capTilt: -0.22, capPitch: 0.3, capShift: -0.05 },
  { x: 0, y: -126, s: 78, roll: -0.13, yaw: -0.2, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 0, y: -146, s: 72, roll: -0.06, yaw: 0.22, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 0, y: -112, s: 78, roll: 0.04, yaw: -0.12, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 0, y: -142, s: 74, roll: 0.07, yaw: -0.18, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 0, y: -136, s: 74, roll: -0.07, yaw: 0.18, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 0, y: -210, s: 48, roll: 0, yaw: 0.1, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
];
