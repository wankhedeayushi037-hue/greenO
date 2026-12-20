import { GroceryProduct } from '../types/grocery';

export interface ProductDynamicMeta {
  varietyOrType: string;
  packContents: string;
  appearanceAndTaste: string;
  suitableUsage: string;
  extraNotes?: string;
  storageTips: string[];
  careNote: string;
  sampleDataNotice: string;
}

const PRODUCT_META_OVERRIDES: Record<string, Partial<ProductDynamicMeta>> = {
  'fruit-apple-indian': {
    varietyOrType: 'Red Apple (Fresh Indian Table Variety)',
    appearanceAndTaste: 'Deep crimson skin with firm, crisp ivory flesh and a balanced sweet-tart bite.',
    suitableUsage: 'Everyday snacking, lunchboxes, fruit salads, smoothies, and sliced breakfast bowls.',
    storageTips: [
      'Store unwashed in the refrigerator crisper drawer (1–4°C) to keep apples crisp longer.',
      'Keep away from leafy greens if storing beyond 3 days, as apples naturally release ethylene.',
      'Rinse gently under cool running water just before slicing or serving.',
    ],
    careNote: 'Keep cut slices lightly brushed with lemon juice to slow natural browning.',
  },
  'deal-banana': {
    varietyOrType: 'Robusta Banana (Fresh Whole Hand)',
    appearanceAndTaste: 'Bright golden-yellow peel with soft, creamy texture and natural sweetness.',
    suitableUsage: 'Quick energy snacking, milkshakes, porridge toppings, baking, and smoothies.',
    storageTips: [
      'Keep at cool room temperature away from direct sunlight; avoid refrigerating unripe hands.',
      'Hang or separate bananas slightly to reduce bruising on the counter.',
      'Once fully speckled and ripe, refrigerate briefly if you prefer to slow further ripening.',
    ],
    careNote: 'Wrapping the crown stem loosely can help reduce rapid darkening in warm kitchens.',
  },
  'fruit-pomegranate': {
    varietyOrType: 'Bhagwa Pomegranate (Whole Ruby Fruit)',
    appearanceAndTaste: 'Glossy red rind enclosing plump, ruby-red arils with juicy sweet-tangy flavor.',
    suitableUsage: 'Fresh bowls, raita garnish, cold-pressed juices, chaats, and festive salads.',
    storageTips: [
      'Store whole fruit in a cool dry spot for a few days or refrigerate for longer freshness.',
      'Once deseeded, place arils in an airtight chilled container and use promptly.',
      'Avoid stacking heavy items on top to protect the outer peel.',
    ],
  },
  'fruit-mango-alphonso': {
    varietyOrType: 'Alphonso Mango (Whole Seasonal Fruit)',
    appearanceAndTaste: 'Warm saffron-golden skin with rich aroma and smooth, fiberless sweet pulp.',
    suitableUsage: 'Fresh slices, aamras, mango lassi, smoothies, kulfi, and seasonal desserts.',
    storageTips: [
      'Keep semi-ripe mangoes at room temperature in a breathable basket until softly fragrant.',
      'Transfer ripe mangoes to the refrigerator and enjoy chilled within 2–3 days.',
      'Wash gently before cutting and dry the skin completely before slicing.',
    ],
  },
  'fruit-grapes-green': {
    varietyOrType: 'Seedless Green Table Grapes',
    appearanceAndTaste: 'Crisp, translucent green berries on fresh stems with refreshing sweet juiciness.',
    suitableUsage: 'Chilled snacking, fruit platters, school tiffins, salads, and yogurt bowls.',
    storageTips: [
      'Refrigerate unwashed inside a perforated bag or vented container.',
      'Wash only the portion you plan to eat right before serving.',
      'Trim any soft berries early to help the rest of the bunch stay firm.',
    ],
  },
  'fruit-watermelon': {
    varietyOrType: 'Striped Red Watermelon',
    appearanceAndTaste: 'Thick dark-green striped rind with deep red, hydrating crisp flesh.',
    suitableUsage: 'Chilled cubes, summer coolers, fresh juice, mint salads, and mocktails.',
    storageTips: [
      'Store whole uncut watermelon in a cool shaded area or fridge if space permits.',
      'Wrap cut watermelon tightly or store cubes in a sealed chilled box.',
      'Always rinse the outer rind thoroughly before slicing with a clean knife.',
    ],
  },
  'deal-tomato': {
    varietyOrType: 'Red Hybrid Cooking Tomato',
    appearanceAndTaste: 'Bright glossy red skin with firm walls, juicy pulp, and balanced tang.',
    suitableUsage: 'Curries, dals, gravies, salsas, soups, salads, and everyday tadka.',
    storageTips: [
      'Store firm tomatoes stem-side up at cool room temperature for best aroma and texture.',
      'Refrigerate only when fully ripe to slow softening, and bring to room temp before slicing.',
      'Wash thoroughly under running water just before cooking.',
    ],
  },
  'deal-potato': {
    varietyOrType: 'Everyday Cooking Potato',
    appearanceAndTaste: 'Smooth golden-tan thin skin with firm creamy flesh suited to daily cooking.',
    suitableUsage: 'Sabzi, parathas, mashed dishes, fries, soups, and roasted trays.',
    storageTips: [
      'Store in a cool, dark, well-ventilated basket or paper bag.',
      'Avoid refrigerating raw potatoes as cold temperatures can affect starch flavor.',
      'Keep separate from onions so both stay firm longer.',
    ],
  },
  'deal-onion': {
    varietyOrType: 'Dry-Cured Red Onion',
    appearanceAndTaste: 'Tight papery red outer skin with crisp layers and pungent sweet-savory flavor.',
    suitableUsage: 'Everyday tadka, salads, biryanis, gravies, chutneys, and pickles.',
    storageTips: [
      'Keep in a dry, airy mesh or slatted basket away from moisture and sunlight.',
      'Do not store in sealed plastic bags or alongside potatoes.',
      'Peel and wrap any leftover cut half tightly in the fridge.',
    ],
  },
  'veg-capsicum': {
    varietyOrType: 'Green Bell Pepper (Capsicum)',
    appearanceAndTaste: 'Shiny deep-green thick walls with crisp crunch and mild herbaceous sweetness.',
    suitableUsage: 'Stir-fries, paneer sabzi, noodles, pizzas, stuffed dishes, and fresh salads.',
    storageTips: [
      'Keep dry and unwashed inside a breathable bag in the refrigerator crisper.',
      'Avoid trapping condensation inside the storage bag.',
      'Deseed and rinse gently right before chopping.',
    ],
  },
  'veg-cauliflower': {
    varietyOrType: 'Whole White Cauliflower Head',
    appearanceAndTaste: 'Compact ivory florets wrapped by crisp green outer leaves.',
    suitableUsage: 'Aloo gobi, pulao, curries, parathas, roasted florets, and pakoras.',
    storageTips: [
      'Keep unwashed in a loosely closed bag in the fridge with stem side facing down.',
      'Remove outer leaves only when preparing to cut into florets.',
      'Soak trimmed florets briefly in salted cool water before rinsing and cooking.',
    ],
  },
  'veg-carrot': {
    varietyOrType: 'Fresh Orange Table Carrot',
    appearanceAndTaste: 'Firm bright orange roots with crisp snap and natural sweetness.',
    suitableUsage: 'Salads, fresh juices, pulao, stir-fries, soups, and halwa.',
    storageTips: [
      'Trim leafy tops if present and store carrots in a sealed chilled bag or damp-lined box.',
      'Keep away from apples to avoid developing mild bitterness.',
      'Wash and scrub or peel lightly right before use.',
    ],
  },
  'rtc-chopped-onion': {
    varietyOrType: 'Pre-Cut Diced Red Onion (greenO Packed)',
    appearanceAndTaste: 'Uniformly diced crisp red onion cubes packed fresh to minimize prep tears.',
    suitableUsage: 'Quick weekday tadka, pulao, omelettes, salads, poha, and gravies.',
    storageTips: [
      'Keep refrigerated continuously at 2–5°C inside the sealed greenO pack.',
      'After opening, reseal tightly or move to an airtight box to contain aroma.',
      'Use promptly once opened for peak crunch and flavor.',
    ],
    careNote: 'Always use a clean, dry spoon when scooping a portion out of the tray.',
  },
  'rtc-diced-carrot': {
    varietyOrType: 'Pre-Cut Diced Orange Carrot (greenO Packed)',
    appearanceAndTaste: 'Evenly cubed sweet orange carrot pieces ready to go straight into the pan.',
    suitableUsage: 'Fried rice, pulao, vegetable soups, upma, khichdi, and stir-fries.',
    storageTips: [
      'Store chilled in the refrigerator immediately upon delivery.',
      'Keep lid sealed tightly to prevent edges from drying out.',
      'Use clean dry utensils and consume promptly after unsealing.',
    ],
    careNote: 'Packaged cut vegetables do not need re-soaking; cook directly from the tray.',
  },
  'rtc-chopped-capsicum': {
    varietyOrType: 'Pre-Cut Green Bell Pepper Cubes (greenO Packed)',
    appearanceAndTaste: 'Seeded, uniformly chopped crunchy green capsicum squares with bright color.',
    suitableUsage: 'Paneer tikka, noodles, fried rice, sandwiches, pizzas, and stir-fries.',
    storageTips: [
      'Keep refrigerated inside the sealed tray at 2–5°C.',
      'Blot any natural surface moisture lightly before high-heat stir-frying.',
      'Reseal unused portion promptly and finish within the recommended chilled window.',
    ],
  },
  'rtc-chopped-cabbage': {
    varietyOrType: 'Pre-Cut Green Cabbage Pieces (greenO Packed)',
    appearanceAndTaste: 'Crisp, clean chopped green cabbage leaves trimmed and ready to toss.',
    suitableUsage: 'Dry sabzi, coleslaw, rolls, momos, noodles, and quick stir-fries.',
    storageTips: [
      'Refrigerate immediately in the sealed greenO pack to preserve leaf crispness.',
      'Avoid leaving at warm room temperature for extended periods.',
      'Keep sealed tightly after opening and use soon for best crunch.',
    ],
  },
  'rtc-diced-tomato': {
    varietyOrType: 'Pre-Cut Diced Red Tomato (greenO Packed)',
    appearanceAndTaste: 'Cleanly cubed ripe red tomatoes ready for instant curries and salsas.',
    suitableUsage: 'Quick masala bases, pasta sauces, dals, chaat toppings, and soups.',
    storageTips: [
      'Keep chilled continuously in the sealed tray at 2–5°C.',
      'Keep the tray flat in the refrigerator to retain natural juice inside.',
      'Use clean utensils and consume quickly after opening.',
    ],
  },
  'rtc-mix-vegetables': {
    varietyOrType: 'Assorted 4-Veg Cut Medley (greenO Packed)',
    appearanceAndTaste: 'Balanced mix of cauliflower florets, diced carrots, green beans, and green peas.',
    suitableUsage: 'Mixed veg curry, pulao, fried rice, soups, and weekday tiffin sabzi.',
    storageTips: [
      'Store strictly refrigerated at 2–5°C inside the sealed greenO tray.',
      'Do not refreeze or leave open on warm countertops.',
      'Reseal tightly if using half the pack and finish promptly.',
    ],
  },
  'flower-red-rose': {
    varietyOrType: 'Long-Stemmed Crimson Red Roses',
    appearanceAndTaste: 'Velvety deep-red petals paired with crisp dark-green stem foliage.',
    suitableUsage: 'Home vases, gifting bouquets, anniversaries, celebrations, and decor.',
    storageTips: [
      'Trim 1–2 cm off each stem diagonally with clean scissors before placing in water.',
      'Remove leaves that sit below the vase waterline to keep water clean.',
      'Refresh cool vase water every 1–2 days and keep away from direct sun or fans.',
    ],
  },
  'flower-marigold': {
    varietyOrType: 'Whole Golden-Orange Marigold Blooms',
    appearanceAndTaste: 'Bright dense saffron-orange petals traditionally chosen for festive freshness.',
    suitableUsage: 'Daily pooja offerings, torans, garlands, rangoli, and festive decor.',
    storageTips: [
      'Store loosely in a cool, airy place or lightly misted cotton cloth inside the fridge.',
      'Avoid sealing wet blooms tightly in plastic to prevent petal browning.',
      'Spread briefly on a clean dry tray if moisture collects on the petals.',
    ],
  },
  'flower-jasmine': {
    varietyOrType: 'Fresh White Mogra Jasmine Buds',
    appearanceAndTaste: 'Delicate ivory buds and blooms known for gentle natural floral aroma.',
    suitableUsage: 'Pooja offerings, hair gajras, festive garlands, and fragrant bowl arrangements.',
    storageTips: [
      'Keep in a cool breathable container lined with a barely damp tissue or leaf.',
      'Store in the refrigerator away from strong-smelling foods like onions or garlic.',
      'Use within 1–2 days while buds remain bright and fragrant.',
    ],
  },
  'flower-lily': {
    varietyOrType: 'Pink Oriental Lily Stems (Bud & Bloom Mix)',
    appearanceAndTaste: 'Graceful blush-pink open petals paired with fresh buds for gradual blooming.',
    suitableUsage: 'Statement vases, festive centerpieces, gifting, and living-room decor.',
    storageTips: [
      'Snip stem ends at an angle and arrange in a clean tall vase filled with fresh cool water.',
      'Trim submerged foliage and place in bright indirect light away from heat vents.',
      'Change vase water every 2 days; buds will open progressively.',
    ],
    careNote: 'Handle delicate stamens carefully to avoid pollen marks on fabric or tabletops.',
  },
  'flower-chrysanthemum': {
    varietyOrType: 'Yellow Chrysanthemum Daisy Stems',
    appearanceAndTaste: 'Cheerful sunny-yellow multi-petal blooms on sturdy leafy stems.',
    suitableUsage: 'Table centerpieces, vase mixes, festive rituals, and long-lasting arrangements.',
    storageTips: [
      'Trim stems cleanly and keep in fresh cool water, removing lower leaves.',
      'Refresh vase water every 2–3 days and re-snip stems lightly.',
      'Keep away from ripening fruit bowls so blooms stay crisp longer.',
    ],
  },
  'flower-mixed-bouquet': {
    varietyOrType: 'Hand-Tied Mixed Floral Bouquet',
    appearanceAndTaste: 'Balanced pairing of crimson roses, pink lilies, and white chrysanthemums wrapped with ribbon.',
    suitableUsage: 'Birthdays, celebrations, thank-you gifts, and special family occasions.',
    storageTips: [
      'Loosen outer wrap slightly when transferring stems to a clean vase with cool water.',
      'Trim stem ends diagonally and strip any foliage resting under the waterline.',
      'Display in a cool shaded spot and top up clean water daily.',
    ],
  },
};

export function getDynamicProductMeta(
  product: GroceryProduct,
  selectedVariantLabel: string
): ProductDynamicMeta {
  const override = PRODUCT_META_OVERRIDES[product.id];

  const categoryFallback: ProductDynamicMeta =
    product.category === 'Fruits'
      ? {
          varietyOrType: `Fresh ${product.name} (${product.subcategory})`,
          packContents: `${selectedVariantLabel} · Selected fresh fruit pack`,
          appearanceAndTaste: product.shortTagline ?? 'Fresh seasonal fruit profile.',
          suitableUsage: 'Fresh snacking, fruit bowls, smoothies, and home desserts.',
          storageTips: [
            'Store at cool room temperature until ripe, then refrigerate to maintain freshness.',
            'Rinse gently under cool running water right before eating.',
          ],
          careNote: 'Handle gently to avoid bruising soft skins.',
          sampleDataNotice:
            'Sample development care guide. Verified supplier specs will appear before production launch.',
        }
      : product.category === 'Vegetables'
      ? {
          varietyOrType: `Fresh ${product.name} (${product.subcategory})`,
          packContents: `${selectedVariantLabel} · Cleaned farm produce pack`,
          appearanceAndTaste: product.shortTagline ?? 'Firm, crisp cooking produce.',
          suitableUsage: 'Daily curries, stir-fries, salads, and home cooking.',
          storageTips: [
            'Store in a cool, dry basket or refrigerator crisper depending on variety.',
            'Wash thoroughly under clean running water before chopping.',
          ],
          careNote: 'Keep away from excess moisture during storage.',
          sampleDataNotice:
            'Sample development care guide. Verified supplier specs will appear before production launch.',
        }
      : product.category === 'Cut Veg'
      ? {
          varietyOrType: `Packaged Cut ${product.name}`,
          packContents: `${selectedVariantLabel} · Sealed greenO hygienic prep pack`,
          appearanceAndTaste: 'Evenly cut and ready to cook directly.',
          suitableUsage: 'Fast weekday curries, pulao, noodles, salads, and soups.',
          storageTips: [
            'Refrigerate immediately at 2–5°C in the sealed greenO pack.',
            'Use clean dry utensils and finish promptly once opened.',
          ],
          careNote: 'Keep sealed between uses to maintain moisture and crispness.',
          sampleDataNotice:
            'Sample development care guide. Verified pack shelf-life dates will be printed on production trays.',
        }
      : {
          varietyOrType: `Fresh ${product.name} (${product.subcategory})`,
          packContents: /stem|bunch|bundle|bouquet/i.test(selectedVariantLabel)
            ? `${selectedVariantLabel} · Fresh floral arrangement`
            : `${selectedVariantLabel} · Loose fresh blooms`,
          appearanceAndTaste: 'Vibrant fresh petals with natural fragrance.',
          suitableUsage: 'Home decor, pooja offerings, celebrations, and gifting.',
          storageTips: [
            'Place trimmed stems in cool fresh water or keep loose buds cool and airy.',
            'Keep away from direct afternoon heat and drafts.',
          ],
          careNote: 'Refresh vase water regularly for longer bloom display.',
          sampleDataNotice:
            'Sample development care guide. Exact stem counts and sourcing details will be confirmed at launch.',
        };

  return {
    varietyOrType: override?.varietyOrType ?? categoryFallback.varietyOrType,
    packContents:
      override?.packContents ??
      (product.category === 'Flowers'
        ? categoryFallback.packContents
        : `${selectedVariantLabel} · ${product.name}`),
    appearanceAndTaste:
      override?.appearanceAndTaste ?? categoryFallback.appearanceAndTaste,
    suitableUsage: override?.suitableUsage ?? categoryFallback.suitableUsage,
    extraNotes: product.shortTagline
      ? `${product.shortTagline} · Pack: ${selectedVariantLabel}`
      : `Pack: ${selectedVariantLabel}`,
    storageTips: override?.storageTips ?? categoryFallback.storageTips,
    careNote: override?.careNote ?? categoryFallback.careNote,
    sampleDataNotice: categoryFallback.sampleDataNotice,
  };
}
