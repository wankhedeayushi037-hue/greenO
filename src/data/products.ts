import bannerBasketWickerImg from '../assets/images/optimized/banner_basket_wicker.webp';
import bannerBulkCrateImg from '../assets/images/optimized/banner_bulk_crate.webp';
import bannerCateringImg from '../assets/images/optimized/banner_catering.webp';
import bannerExploreAllImg from '../assets/images/optimized/banner_explore_all.webp';
import catCutVegImg from '../assets/images/optimized/cat_cut_veg.webp';
import catFlowersImg from '../assets/images/optimized/cat_flowers.webp';
import catFruitsImg from '../assets/images/optimized/cat_fruits.webp';
import catVegetablesImg from '../assets/images/optimized/cat_vegetables.webp';
import dealBananaImg from '../assets/images/optimized/deal_banana.webp';
import dealOnionImg from '../assets/images/optimized/deal_onion.webp';
import dealPotatoImg from '../assets/images/optimized/deal_potato.webp';
import dealTomatoImg from '../assets/images/optimized/deal_tomato.webp';
import flowerChrysanthemumImg from '../assets/images/optimized/flower_chrysanthemum.webp';
import flowerJasmineImg from '../assets/images/optimized/flower_jasmine.webp';
import flowerLilyImg from '../assets/images/optimized/flower_lily.webp';
import flowerMarigoldImg from '../assets/images/optimized/flower_marigold.webp';
import flowerMixedBouquetImg from '../assets/images/optimized/flower_mixed_bouquet.webp';
import flowerRedRoseImg from '../assets/images/optimized/flower_red_rose.webp';
import fruitAppleImg from '../assets/images/optimized/fruit_apple.webp';
import fruitGrapesImg from '../assets/images/optimized/fruit_grapes.webp';
import fruitMangoImg from '../assets/images/optimized/fruit_mango.webp';
import fruitPomegranateImg from '../assets/images/optimized/fruit_pomegranate.webp';
import fruitWatermelonImg from '../assets/images/optimized/fruit_watermelon.webp';
import greenoHeaderLogoImg from '../assets/images/optimized/greeno_logo_header.png';
import rtcChoppedCabbageImg from '../assets/images/optimized/rtc_chopped_cabbage.webp';
import rtcChoppedCapsicumImg from '../assets/images/optimized/rtc_chopped_capsicum.webp';
import rtcChoppedOnionImg from '../assets/images/optimized/rtc_chopped_onion.webp';
import rtcDicedCarrotImg from '../assets/images/optimized/rtc_diced_carrot.webp';
import rtcDicedTomatoImg from '../assets/images/optimized/rtc_diced_tomato.webp';
import rtcMixVegetablesImg from '../assets/images/optimized/rtc_mix_vegetables.webp';
import vegCapsicumImg from '../assets/images/optimized/veg_capsicum.webp';
import vegCarrotImg from '../assets/images/optimized/veg_carrot.webp';
import vegCauliflowerImg from '../assets/images/optimized/veg_cauliflower.webp';
import { GroceryProduct, ProductCategory } from '../types/grocery';

export const GREENO_HEADER_LOGO = greenoHeaderLogoImg;

export const HOMEPAGE_MEDIA = {
  cateringTrays: bannerCateringImg,
  buildBasketHarvest: bannerBasketWickerImg,
  bulkWoodenCrate: bannerBulkCrateImg,
  exploreAllBannerBasket: bannerExploreAllImg,
  categoryFruits: catFruitsImg,
  categoryVegetables: catVegetablesImg,
  categoryFlowers: catFlowersImg,
  categoryCutVeg: catCutVegImg,
} as const;

export const HERO_HARVEST_IMAGE = bannerBasketWickerImg;

export const CATEGORIES: ProductCategory[] = [
  'Fruits',
  'Vegetables',
  'Cut Veg',
  'Flowers',
  'All',
];

export const FREE_DELIVERY_THRESHOLD = 199;
export const STANDARD_DELIVERY_FEE = 25;

export function formatInr(amount: number): string {
  return Number.isInteger(amount) ? `₹${amount}` : `₹${amount.toFixed(2)}`;
}

export function calcDiscountPercent(
  price: number,
  originalPrice?: number
): number | null {
  if (!originalPrice || originalPrice <= price) return null;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

/**
 * Shared single-source-of-truth SKUs across Homepage Great Deals, Ready to Cook,
 * Category Pages, Today's Fresh Picks, and All Products.
 */
export const GREAT_DEALS_PRODUCTS: GroceryProduct[] = [
  {
    id: 'deal-tomato',
    name: 'Tomato',
    category: 'Vegetables',
    subcategory: 'Fruiting',
    section: 'great-deals',
    origin: 'Nagpur Farm Belt',
    harvestNote: 'Morning Harvest',
    shortTagline: 'Fresh & Juicy',
    unit: '1 kg',
    price: 22,
    originalPrice: 32,
    image: dealTomatoImg,
    badgeType: 'discount',
    inStock: true,
    description:
      'Vine-ripened red hybrid tomatoes selected daily at peak juiciness and firmness for everyday cooking.',
    nutritionHighlight: 'Rich in lycopene, vitamin C, and natural antioxidants.',
    variants: [
      { id: '1kg', label: '1 kg', price: 22, originalPrice: 32 },
      { id: '2kg', label: '2 kg Family Pack', price: 42, originalPrice: 64 },
    ],
    featuredRank: 1,
  },
  {
    id: 'deal-potato',
    name: 'Potato',
    category: 'Vegetables',
    subcategory: 'Root',
    section: 'great-deals',
    origin: 'Indore Farm Co-op',
    harvestNote: 'Clean Washed',
    shortTagline: 'All Purpose',
    unit: '1 kg',
    price: 18,
    originalPrice: 24,
    image: dealPotatoImg,
    inStock: true,
    description:
      'Firm, thin-skinned everyday potatoes gently brushed clean for curries, fries, and roasts.',
    nutritionHighlight: 'Good source of potassium, vitamin B6, and dietary fiber.',
    variants: [
      { id: '1kg', label: '1 kg', price: 18, originalPrice: 24 },
      { id: '2kg', label: '2 kg Saver Bag', price: 34, originalPrice: 48 },
    ],
    featuredRank: 2,
  },
  {
    id: 'deal-onion',
    name: 'Onion',
    category: 'Vegetables',
    subcategory: 'Root',
    section: 'great-deals',
    origin: 'Nashik Valley',
    harvestNote: 'Crisp Dry-Cured',
    shortTagline: 'Strong & Flavorful',
    unit: '1 kg',
    price: 24,
    originalPrice: 30,
    image: dealOnionImg,
    inStock: true,
    description:
      'Aromatic Nashik red onions with tight papery skins and sharp, sweet-savory depth.',
    nutritionHighlight: 'Natural prebiotics and quercetin-rich phytonutrients.',
    variants: [
      { id: '1kg', label: '1 kg', price: 24, originalPrice: 30 },
      { id: '2kg', label: '2 kg Kitchen Pack', price: 46, originalPrice: 60 },
    ],
    featuredRank: 3,
  },
  {
    id: 'deal-banana',
    name: 'Banana',
    categoryDisplayName: 'Banana (Robusta)',
    category: 'Fruits',
    subcategory: 'Bananas',
    section: 'great-deals',
    origin: 'Jalgaon Orchards',
    harvestNote: 'Naturally Ripened',
    shortTagline: 'Naturally Sweet',
    unit: '1 dozen',
    price: 32,
    originalPrice: 39,
    image: dealBananaImg,
    inStock: true,
    description:
      'Sweet, creamy Robusta bananas ripened naturally without carbide for daily breakfasts and smoothies.',
    nutritionHighlight: 'Instant natural energy with potassium & vitamin B6.',
    variants: [
      { id: '1dozen', label: '1 dozen', price: 32, originalPrice: 39 },
      { id: 'halfdozen', label: '6 pcs Pack', price: 18, originalPrice: 22 },
    ],
    featuredRank: 4,
  },
];

export const READY_TO_COOK_PRODUCTS: GroceryProduct[] = [
  {
    id: 'rtc-chopped-onion',
    name: 'Chopped Onion',
    category: 'Cut Veg',
    subcategory: 'Onion',
    section: 'ready-to-cook',
    origin: 'greenO Hygienic Kitchen',
    harvestNote: 'Cut Fresh Today',
    shortTagline: 'Fresh & Ready to Cook',
    unit: '500 g',
    price: 28,
    image: rtcChoppedOnionImg,
    inStock: true,
    description:
      'Evenly diced red onions triple-washed in RO chilled water and packed fresh to save prep time.',
    nutritionHighlight: 'Zero preservatives · hygienic food-grade seal.',
    variants: [
      { id: '500g', label: '500 g', price: 28 },
      { id: '1kg', label: '1 kg Catering Pack', price: 54 },
    ],
    featuredRank: 5,
  },
  {
    id: 'rtc-diced-carrot',
    name: 'Diced Carrot',
    category: 'Cut Veg',
    subcategory: 'Carrot',
    section: 'ready-to-cook',
    origin: 'greenO Hygienic Kitchen',
    harvestNote: 'Cut Fresh Today',
    shortTagline: 'Cleaned & Uniform Cut',
    unit: '500 g',
    price: 34,
    image: rtcDicedCarrotImg,
    inStock: true,
    description:
      'Uniform, crisp cubes of sweet orange carrots ready for pulao, stir-fries, and vegetable soups.',
    nutritionHighlight: 'High beta-carotene & vitamin A, chilled-packed.',
    variants: [
      { id: '500g', label: '500 g', price: 34 },
      { id: '1kg', label: '1 kg Family Pack', price: 65 },
    ],
    featuredRank: 6,
  },
  {
    id: 'rtc-chopped-capsicum',
    name: 'Chopped Capsicum',
    category: 'Cut Veg',
    subcategory: 'Capsicum',
    section: 'ready-to-cook',
    origin: 'greenO Hygienic Kitchen',
    harvestNote: 'Cut Fresh Today',
    shortTagline: 'Fresh & Crunchy',
    unit: '500 g',
    price: 38,
    image: rtcChoppedCapsicumImg,
    inStock: true,
    description:
      'Crunchy green bell pepper squares seeded, washed, and pre-cut for noodles, paneer, and salads.',
    nutritionHighlight: 'Fresh vitamin C crunch · cold-chain handled.',
    variants: [
      { id: '500g', label: '500 g', price: 38 },
      { id: '250g', label: '250 g Trial Pack', price: 22 },
    ],
    featuredRank: 7,
  },
  {
    id: 'rtc-chopped-cabbage',
    name: 'Chopped Cabbage',
    category: 'Cut Veg',
    subcategory: 'Cabbage',
    section: 'ready-to-cook',
    origin: 'greenO Hygienic Kitchen',
    harvestNote: 'Cut Fresh Today',
    shortTagline: 'Washed & Ready to Cook',
    unit: '500 g',
    price: 26,
    image: rtcChoppedCabbageImg,
    inStock: true,
    description:
      'Crisp, tender chopped green cabbage leaves sanitized and cut cleanly for sabzi, slaws, and wraps.',
    nutritionHighlight: 'Rich in dietary fiber and vitamin K · zero waste.',
    variants: [
      { id: '500g', label: '500 g', price: 26 },
      { id: '1kg', label: '1 kg Family Pack', price: 49 },
    ],
    featuredRank: 8,
  },
];

export const CATEGORY_CATALOG_PRODUCTS: GroceryProduct[] = [
  // Fruits (plus deal-banana above)
  {
    id: 'fruit-apple-indian',
    name: 'Apple',
    categoryDisplayName: 'Apple (Indian)',
    category: 'Fruits',
    subcategory: 'Apples',
    section: 'catalog',
    origin: 'Himachal Orchards',
    harvestNote: 'Morning Harvest',
    shortTagline: 'Crisp & Juicy',
    unit: '1 kg',
    price: 139,
    originalPrice: 164,
    image: fruitAppleImg,
    badgeType: 'discount',
    inStock: true,
    description:
      'Crisp, sweet crimson apples sourced from high-altitude Himalayan orchards with natural crunch.',
    nutritionHighlight: 'Rich in pectin fiber, vitamin C, and natural polyphenols.',
    variants: [
      { id: '1kg', label: '1 kg', price: 139, originalPrice: 164 },
      { id: '500g', label: '500 g', price: 74, originalPrice: 86 },
      { id: '2kg', label: '2 kg Family Box', price: 268, originalPrice: 328 },
    ],
    featuredRank: 1.5,
  },
  {
    id: 'fruit-pomegranate',
    name: 'Pomegranate',
    category: 'Fruits',
    subcategory: 'More',
    section: 'catalog',
    origin: 'Solapur Farms',
    harvestNote: 'Ruby Arils',
    shortTagline: 'Rich in Antioxidants',
    unit: '1 kg',
    price: 169,
    image: fruitPomegranateImg,
    inStock: true,
    description:
      'Bhagwa pomegranates packed with sweet, deep-red juicy seeds ready for snacking and fresh juice.',
    nutritionHighlight: 'Dense punicalagin antioxidants & potassium.',
    variants: [
      { id: '1kg', label: '1 kg', price: 169 },
      { id: '500g', label: '500 g', price: 89 },
    ],
    featuredRank: 9,
  },
  {
    id: 'fruit-mango-alphonso',
    name: 'Mango',
    categoryDisplayName: 'Mango (Alphonso)',
    category: 'Fruits',
    subcategory: 'Mangoes',
    section: 'catalog',
    origin: 'Ratnagiri Belt',
    harvestNote: 'Carbide-Free Ripened',
    shortTagline: 'Sweet & Aromatic',
    unit: '1 kg',
    price: 199,
    image: fruitMangoImg,
    inStock: true,
    description:
      'Golden-saffron Ratnagiri Alphonso mangoes with rich honeyed aroma and smooth fiberless pulp.',
    nutritionHighlight: 'High in vitamin A, beta-carotene, and vitamin C.',
    variants: [
      { id: '1kg', label: '1 kg', price: 199 },
      { id: '2kg', label: '2 kg Orchard Box', price: 385 },
    ],
    featuredRank: 10,
  },
  {
    id: 'fruit-grapes-green',
    name: 'Grapes',
    categoryDisplayName: 'Grapes (Green)',
    category: 'Fruits',
    subcategory: 'Grapes',
    section: 'catalog',
    origin: 'Nashik Vineyards',
    harvestNote: 'Seedless Crisp',
    shortTagline: 'Seedless & Refreshing',
    unit: '500 g',
    price: 89,
    image: fruitGrapesImg,
    badgeType: 'bestseller',
    inStock: true,
    description:
      'Crisp, juicy seedless green Thompson grapes sorted and chilled straight from Nashik vineyards.',
    nutritionHighlight: 'Natural resveratrol, hydration & vitamin K.',
    variants: [
      { id: '500g', label: '500 g', price: 89 },
      { id: '1kg', label: '1 kg Pack', price: 169 },
    ],
    featuredRank: 11,
  },
  {
    id: 'fruit-watermelon',
    name: 'Watermelon',
    category: 'Fruits',
    subcategory: 'More',
    section: 'catalog',
    origin: 'Nagpur Riverbed Farms',
    harvestNote: 'Sun-Ripened',
    shortTagline: 'Hydrating & Refreshing',
    unit: '1 pc (2–3 kg)',
    price: 89,
    image: fruitWatermelonImg,
    inStock: true,
    description:
      'Deep crimson striped Kiran watermelons selected for high sweetness and crisp refreshing crunch.',
    nutritionHighlight: '92% hydrating electrolyte water + natural lycopene.',
    variants: [
      { id: '1pc', label: '1 pc (2–3 kg)', price: 89 },
      { id: 'halfpc', label: 'Half Cut (1.2 kg)', price: 49 },
    ],
    featuredRank: 12,
  },

  // Vegetables (plus Tomato, Potato, Onion above)
  {
    id: 'veg-capsicum',
    name: 'Capsicum',
    category: 'Vegetables',
    subcategory: 'Fruiting',
    section: 'catalog',
    origin: 'Pune Polyhouse Farms',
    harvestNote: 'Glossy & Thick-Walled',
    shortTagline: 'Crisp & Fresh',
    unit: '500 g',
    price: 38,
    image: vegCapsicumImg,
    inStock: true,
    description:
      'Crunchy thick-walled green bell peppers harvested fresh for curries, stir-fries, pizzas, and salads.',
    nutritionHighlight: 'Twice the vitamin C of citrus per serving.',
    variants: [
      { id: '500g', label: '500 g', price: 38 },
      { id: '250g', label: '250 g', price: 21 },
      { id: '1kg', label: '1 kg', price: 72 },
    ],
    featuredRank: 13,
  },
  {
    id: 'veg-cauliflower',
    name: 'Cauliflower',
    category: 'Vegetables',
    subcategory: 'Exotic',
    section: 'catalog',
    origin: 'Nagpur Morning Mandi',
    harvestNote: 'Tight Ivory Curds',
    shortTagline: 'Fresh & Tender',
    unit: '1 pc (600–800 g)',
    price: 36,
    image: vegCauliflowerImg,
    inStock: true,
    description:
      'Compact snow-white cauliflower curds trimmed with protective green jacket leaves for crisp texture.',
    nutritionHighlight: 'Rich in choline, fiber, and vitamin C.',
    variants: [
      { id: '1pc', label: '1 pc (600–800 g)', price: 36 },
      { id: '2pcs', label: '2 pcs Combo', price: 69 },
    ],
    featuredRank: 14,
  },
  {
    id: 'veg-carrot',
    name: 'Carrot',
    category: 'Vegetables',
    subcategory: 'Root',
    section: 'catalog',
    origin: 'Ooty & Nilgiri Hills',
    harvestNote: 'Sweet Crunchy Roots',
    shortTagline: 'Rich in Nutrients',
    unit: '500 g',
    price: 34,
    image: vegCarrotImg,
    inStock: true,
    description:
      'Tender, naturally sweet bright orange carrots washed clean for salads, juices, and everyday cooking.',
    nutritionHighlight: 'Packed with beta-carotene for vision & immunity.',
    variants: [
      { id: '500g', label: '500 g', price: 34 },
      { id: '1kg', label: '1 kg Pack', price: 64 },
    ],
    featuredRank: 15,
  },

  // Cut Vegetables (plus Chopped Onion, Diced Carrot, Chopped Capsicum, Chopped Cabbage above)
  {
    id: 'rtc-diced-tomato',
    name: 'Diced Tomato',
    category: 'Cut Veg',
    subcategory: 'More',
    section: 'catalog',
    origin: 'greenO Hygienic Kitchen',
    harvestNote: 'Cut Fresh Today',
    shortTagline: 'Fresh & Juicy',
    unit: '500 g',
    price: 32,
    image: rtcDicedTomatoImg,
    inStock: true,
    description:
      'Plump red tomatoes cleanly diced into uniform cubes and sealed chilled for instant gravies and salsas.',
    nutritionHighlight: 'No added water or preservatives · sealed fresh.',
    variants: [
      { id: '500g', label: '500 g', price: 32 },
      { id: '1kg', label: '1 kg Kitchen Pack', price: 60 },
    ],
    featuredRank: 16,
  },
  {
    id: 'rtc-mix-vegetables',
    name: 'Mix Vegetables',
    category: 'Cut Veg',
    subcategory: 'Mix Veg',
    section: 'catalog',
    origin: 'greenO Hygienic Kitchen',
    harvestNote: 'Cut Fresh Today',
    shortTagline: 'Assorted & Ready to Cook',
    unit: '500 g',
    price: 56,
    image: rtcMixVegetablesImg,
    inStock: true,
    description:
      'Balanced medley of cauliflower florets, diced carrots, chopped green beans, and tender green peas.',
    nutritionHighlight: '4-vegetable antioxidant blend · zero prep waste.',
    variants: [
      { id: '500g', label: '500 g', price: 56 },
      { id: '1kg', label: '1 kg Family Pack', price: 108 },
    ],
    featuredRank: 17,
  },

  // Flowers (6 items)
  {
    id: 'flower-red-rose',
    name: 'Red Rose',
    category: 'Flowers',
    subcategory: 'Roses',
    section: 'catalog',
    origin: 'Talegaon Polyhouses',
    harvestNote: 'Dawn-Cut Blooms',
    shortTagline: 'Fresh & Fragrant',
    unit: '10 stems',
    price: 149,
    originalPrice: 175,
    image: flowerRedRoseImg,
    badgeType: 'discount',
    inStock: true,
    description:
      'Long-stemmed velvety crimson Dutch roses cut at dawn and hydrated for lasting vase freshness.',
    nutritionHighlight: 'Moisture-locked stem wrap · 5+ day vase life.',
    variants: [
      { id: '10stems', label: '10 stems', price: 149, originalPrice: 175 },
      { id: '20stems', label: '20 stems Bunch', price: 279, originalPrice: 340 },
    ],
    featuredRank: 18,
  },
  {
    id: 'flower-marigold',
    name: 'Marigold',
    category: 'Flowers',
    subcategory: 'Marigold',
    section: 'catalog',
    origin: 'greenO Floriculture',
    harvestNote: 'Morning Harvest',
    shortTagline: 'Bright & Long Lasting',
    unit: '500 g',
    price: 79,
    image: flowerMarigoldImg,
    badgeType: 'bestseller',
    inStock: true,
    description:
      'Vibrant saffron-gold genda marigold blooms sorted whole for pooja offerings, torans, and festivities.',
    nutritionHighlight: 'Hand-graded full petals · vibrant festive color.',
    variants: [
      { id: '500g', label: '500 g', price: 79 },
      { id: '250g', label: '250 g', price: 49 },
      { id: '1kg', label: '1 kg Event Bag', price: 149 },
    ],
    featuredRank: 5.5,
  },
  {
    id: 'flower-jasmine',
    name: 'Jasmine',
    category: 'Flowers',
    subcategory: 'Jasmine',
    section: 'catalog',
    origin: 'Madurai & Wardha Growers',
    harvestNote: 'Morning Dew Pick',
    shortTagline: 'Aromatic & Fresh',
    unit: '100 g',
    price: 99,
    image: flowerJasmineImg,
    inStock: true,
    description:
      'Fresh ivory mogra jasmine buds bursting with sweet floral fragrance for gajras and daily worship.',
    nutritionHighlight: 'Breathable leaf-lined pack preserves cool aroma.',
    variants: [
      { id: '100g', label: '100 g', price: 99 },
      { id: '250g', label: '250 g Festive Pack', price: 229 },
    ],
    featuredRank: 19,
  },
  {
    id: 'flower-lily',
    name: 'Lily',
    category: 'Flowers',
    subcategory: 'Lily',
    section: 'catalog',
    origin: 'Himachal Floriculture',
    harvestNote: 'Bud & Bloom Mix',
    shortTagline: 'Elegant & Premium',
    unit: '5 stems',
    price: 199,
    image: flowerLilyImg,
    inStock: true,
    description:
      'Showy blush-pink Oriental lily stems with open blossoms and fresh buds for home decor and gifting.',
    nutritionHighlight: 'Cut in tight bud stage for extended indoor bloom.',
    variants: [
      { id: '5stems', label: '5 stems', price: 199 },
      { id: '10stems', label: '10 stems Bundle', price: 379 },
    ],
    featuredRank: 20,
  },
  {
    id: 'flower-chrysanthemum',
    name: 'Chrysanthemum',
    category: 'Flowers',
    subcategory: 'More',
    section: 'catalog',
    origin: 'Pune Greenhouses',
    harvestNote: 'Cheerful Blooms',
    shortTagline: 'Fresh & Vibrant',
    unit: '10 stems',
    price: 129,
    image: flowerChrysanthemumImg,
    inStock: true,
    description:
      'Sunny yellow multi-headed chrysanthemum daisy stems prized for long-lasting centerpiece arrangements.',
    nutritionHighlight: 'Up to 10-day vase longevity with clean foliage.',
    variants: [
      { id: '10stems', label: '10 stems', price: 129 },
      { id: '20stems', label: '20 stems Vase Pack', price: 239 },
    ],
    featuredRank: 21,
  },
  {
    id: 'flower-mixed-bouquet',
    name: 'Mixed Flower Bouquet',
    category: 'Flowers',
    subcategory: 'Bouquets',
    section: 'catalog',
    origin: 'greenO Floral Studio',
    harvestNote: 'Hand-Tied to Order',
    shortTagline: 'Roses, Lily & Chrysanthemum',
    unit: '1 bouquet',
    price: 349,
    image: flowerMixedBouquetImg,
    inStock: true,
    description:
      'Designer hand-tied bouquet blending crimson roses, pink Oriental lilies, and white chrysanthemums with ribbon.',
    nutritionHighlight: 'Gift-ready pastel wrap with hydration stem sleeve.',
    variants: [
      { id: '1bouquet', label: '1 bouquet', price: 349 },
      { id: 'deluxe', label: 'Deluxe Grand Bouquet', price: 549 },
    ],
    featuredRank: 22,
  },
];

export const EXTRA_CATALOG_PRODUCTS = CATEGORY_CATALOG_PRODUCTS;

export const GROCERY_PRODUCTS: GroceryProduct[] = [
  ...GREAT_DEALS_PRODUCTS,
  ...READY_TO_COOK_PRODUCTS,
  ...CATEGORY_CATALOG_PRODUCTS,
];

export const FRESH_PICKS_IDS_BY_CATEGORY: Record<
  Exclude<ProductCategory, 'All'>,
  string[]
> = {
  Fruits: [
    'fruit-apple-indian',
    'deal-banana',
    'fruit-mango-alphonso',
    'fruit-grapes-green',
  ],
  Vegetables: ['deal-tomato', 'deal-potato', 'deal-onion', 'veg-capsicum'],
  'Cut Veg': [
    'rtc-chopped-onion',
    'rtc-diced-carrot',
    'rtc-chopped-capsicum',
    'rtc-chopped-cabbage',
  ],
  Flowers: ['flower-red-rose', 'flower-marigold', 'flower-jasmine', 'flower-lily'],
};

export function getProductsForCategory(category: ProductCategory): GroceryProduct[] {
  if (category === 'All') {
    return [...GROCERY_PRODUCTS].sort((a, b) => a.featuredRank - b.featuredRank);
  }
  return GROCERY_PRODUCTS.filter((p) => p.category === category).sort(
    (a, b) => a.featuredRank - b.featuredRank
  );
}
