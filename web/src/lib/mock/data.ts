import type { Badge, Banner, Brand, Category, Review, SiteInfo, Testimonial } from "../types";

// Sample catalogue used when THINKCART_API_URL is not set. Names, copy and artwork are ThinkCart's own.

export const site: SiteInfo = {
  name: "ThinkCart",
  hotline: "09610-000000",
  whatsapp: "8801700000000",
  email: "support@thinkcart.test",
  address: "House 12, Road 5, Dhanmondi, Dhaka 1205",
  social: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    youtube: "https://youtube.com/",
    tiktok: null,
  },
  guestCheckout: true,
  otpRequired: false,
};

const cat = (categoryId: number, slug: string, name: string, nameLocal: string): Category => ({
  categoryId,
  parentId: null,
  slug,
  name,
  nameLocal,
  imageUrl: `/art/${slug}.svg`,
  iconUrl: null,
  isFeatured: true,
  children: [],
});

export const categories: Category[] = [
  cat(1, "oil-ghee", "Oil & Ghee", "তেল ও ঘি"),
  cat(2, "honey", "Honey", "মধু"),
  cat(3, "dates", "Dates", "খেজুর"),
  cat(4, "spices", "Spices", "মসলা"),
  cat(5, "nuts-seeds", "Nuts & Seeds", "বাদাম ও বীজ"),
  cat(6, "beverage", "Beverage", "পানীয়"),
  cat(7, "rice", "Rice", "চাল"),
  cat(8, "flours-lentils", "Flours & Lentils", "আটা ও ডাল"),
  cat(9, "organic", "Organic", "অর্গানিক"),
];

export const brands: Brand[] = [
  { brandId: 1, slug: "thinkcart-naturals", name: "ThinkCart Naturals", logoUrl: null, isFeatured: true },
  { brandId: 2, slug: "sonar-gaon", name: "Sonar Gaon", logoUrl: null, isFeatured: true },
  { brandId: 3, slug: "green-valley", name: "Green Valley", logoUrl: null, isFeatured: true },
  { brandId: 4, slug: "desert-pearl", name: "Desert Pearl", logoUrl: null, isFeatured: true },
  { brandId: 5, slug: "mountain-leaf", name: "Mountain Leaf", logoUrl: null, isFeatured: true },
];

export const badges: Record<string, Badge> = {
  "best-selling": { name: "Best Selling", slug: "best-selling", color: "#b45309" },
  "new-arrival": { name: "New Arrival", slug: "new-arrival", color: "#0369a1" },
  offer: { name: "Offer", slug: "offer", color: "#be123c" },
  organic: { name: "Organic Certified", slug: "organic", color: "#047857" },
};

/** One sellable product — every pack size is its own product with its own slug, SKU, price and stock. */
export type MockProduct = {
  id: number;
  slug: string;
  name: string;
  nameLocal: string | null;
  category: string;
  brandId: number | null;
  art: string;
  badges: string[];
  short: string;
  description: string;
  videoUrl: string | null;
  origin: string | null;
  featured: boolean;
  sold: number;
  sku: string;
  packLabel: string | null;
  packSize: number | null;
  packUnit: string | null;
  weightG: number;
  price: number;
  compareAt: number | null;
  stock: number;
  /** Product slugs. */
  related: string[];
  /** Product slugs. */
  together: string[];
};

type Pack = {
  label: string | null;
  packSize: number | null;
  packUnit: string | null;
  weightG: number;
  price: number;
  compareAt: number | null;
  stock: number;
};

function pack(label: string, price: number, compareAt: number | null, weightG: number, stock = 40): Pack {
  const match = /^([\d.]+)\s*(g|kg|ml|l|pcs)/i.exec(label.replace("liter", "l").replace("gm", "g"));
  return {
    label: match ? label : null,
    packSize: match ? Number(match[1]) : null,
    packUnit: match ? match[2].toLowerCase() : null,
    weightG,
    price,
    compareAt,
    stock,
  };
}

function about(intro: string, points: string[], use: string): string {
  return `<p>${intro}</p><h3>Why you'll love it</h3><ul>${points.map((point) => `<li>${point}</li>`).join("")}</ul><h3>How to use</h3><p>${use}</p><h3>Storage</h3><p>Keep the lid tightly closed and store in a cool, dry place away from direct sunlight.</p>`;
}

/**
 * A seed groups the pack sizes of one line ("Sundarban Honey" 500g / 1kg) only to keep this file short;
 * each pack is expanded into its own product below. `related` / `together` name seed slugs.
 */
type Seed = Omit<MockProduct, "id" | "sku" | "packLabel" | "packSize" | "packUnit" | "weightG" | "price" | "compareAt" | "stock"> & {
  packs: Pack[];
};
const seeds: Seed[] = [
  {
    slug: "sundarban-honey",
    name: "Sundarban Honey",
    nameLocal: "সুন্দরবনের মধু",
    category: "honey",
    brandId: 1,
    art: "honey",
    badges: ["best-selling", "offer"],
    short: "Wild multi-floral honey collected from the mangrove forests of the Sundarbans.",
    description: about(
      "Collected by local honey hunters from wild hives deep in the Sundarbans, this honey has a bright amber colour and a light floral tang from the mangrove blossoms.",
      ["Raw and unheated — no added sugar or syrup", "Naturally rich in enzymes and antioxidants", "Lab-tested every batch for purity"],
      "Stir a spoon into warm water with lemon in the morning, drizzle over yoghurt or oats, or use it in place of sugar in tea.",
    ),
    videoUrl: null,
    origin: "Sundarbans, Bangladesh",
    featured: true,
    sold: 980,
    packs: [pack("500g", 1250, 1350, 650), pack("1kg", 2300, 2500, 1200)],
    related: ["black-seed-honey", "lychee-flower-honey", "cashew-nuts"],
    together: ["deshi-mustard-oil"],
  },
  {
    slug: "black-seed-honey",
    name: "Black Seed Honey",
    nameLocal: "কালোজিরা ফুলের মধু",
    category: "honey",
    brandId: 1,
    art: "honey",
    badges: ["best-selling"],
    short: "Dark, robust honey from black seed (kalojira) blossoms.",
    description: about(
      "Black seed honey is darker and bolder than most honeys, with a slightly bitter finish that many families prefer for winter.",
      ["Single-flower honey from kalojira fields", "Deep flavour and aroma", "No additives"],
      "Take a spoon on its own or mix with warm milk before bed.",
    ),
    videoUrl: null,
    origin: "Bangladesh",
    featured: true,
    sold: 640,
    packs: [pack("500g", 800, null, 650), pack("1kg", 1600, null, 1200)],
    related: ["sundarban-honey", "lychee-flower-honey"],
    together: ["chia-seeds"],
  },
  {
    slug: "lychee-flower-honey",
    name: "Lychee Flower Honey",
    nameLocal: "লিচু ফুলের মধু",
    category: "honey",
    brandId: 2,
    art: "honey",
    badges: [],
    short: "Light, sweet honey with a gentle lychee aroma.",
    description: about(
      "Harvested during the lychee blossom season, this honey is pale golden and mild — a favourite with children.",
      ["Mild and floral", "Great for baking and tea", "Pure single-season harvest"],
      "Use on toast, pancakes or in smoothies.",
    ),
    videoUrl: null,
    origin: "Dinajpur, Bangladesh",
    featured: false,
    sold: 410,
    packs: [pack("250g", 350, null, 350), pack("500g", 700, null, 650), pack("1kg", 1300, 1400, 1200)],
    related: ["sundarban-honey", "black-seed-honey"],
    together: [],
  },
  {
    slug: "deshi-mustard-oil",
    name: "Deshi Mustard Oil",
    nameLocal: "দেশি সরিষার তেল",
    category: "oil-ghee",
    brandId: 2,
    art: "oil",
    badges: ["best-selling"],
    short: "Cold-pressed mustard oil from the traditional wooden ghani.",
    description: about(
      "Pressed slowly in a wooden ghani at low temperature, so the oil keeps its sharp aroma and natural pungency.",
      ["Wooden-ghani cold pressed", "No blending or chemicals", "The real taste of home cooking"],
      "Ideal for bhorta, fish curry, pickles and everyday cooking.",
    ),
    videoUrl: null,
    origin: "Sirajganj, Bangladesh",
    featured: true,
    sold: 1250,
    packs: [pack("1 liter", 340, null, 1050), pack("2 liter", 680, null, 2050), pack("5 liter", 1700, 1800, 5100)],
    related: ["gawa-ghee", "turmeric-powder"],
    together: ["gawa-ghee"],
  },
  {
    slug: "gawa-ghee",
    name: "Gawa Ghee",
    nameLocal: "গাওয়া ঘি",
    category: "oil-ghee",
    brandId: 1,
    art: "ghee",
    badges: ["best-selling", "offer"],
    short: "Traditional cow ghee slow-cooked from fresh cream.",
    description: about(
      "Made in small batches from fresh cow's milk cream and slow-cooked until golden and nutty, the way it has been made in Pabna for generations.",
      ["Rich grainy texture and aroma", "Packed in airtight glass jars", "Nothing added"],
      "Spoon over hot rice, use for polao and biryani, or finish dal with a teaspoon.",
    ),
    videoUrl: null,
    origin: "Pabna, Bangladesh",
    featured: true,
    sold: 870,
    packs: [pack("500g", 950, 1000, 700), pack("1kg", 1890, 1990, 1300)],
    related: ["deshi-mustard-oil", "coconut-oil"],
    together: ["deshi-mustard-oil"],
  },
  {
    slug: "coconut-oil",
    name: "Extra Virgin Coconut Oil",
    nameLocal: "নারিকেল তেল",
    category: "organic",
    brandId: 3,
    art: "oil",
    badges: ["organic"],
    short: "Cold-pressed virgin coconut oil for cooking, hair and skin.",
    description: about(
      "Pressed from fresh coconut meat without heat, so it stays clear, fragrant and full of natural lauric acid.",
      ["Certified organic", "Cold pressed, unrefined", "Kitchen and beauty use"],
      "Cook at medium heat, add to smoothies, or massage into hair and skin.",
    ),
    videoUrl: null,
    origin: "Sri Lanka",
    featured: false,
    sold: 220,
    packs: [pack("500ml", 1260, null, 650), pack("1 liter", 2080, null, 1200)],
    related: ["gawa-ghee", "moringa-powder"],
    together: [],
  },
  {
    slug: "ajwa-dates",
    name: "Ajwa Premium Dates",
    nameLocal: "আজওয়া খেজুর",
    category: "dates",
    brandId: 4,
    art: "dates",
    badges: ["best-selling"],
    short: "Soft, dark Ajwa dates from Madinah.",
    description: about(
      "Ajwa dates are small, almost black and wonderfully soft, with a mild sweetness and a hint of prune.",
      ["Fresh season stock", "Hand-sorted A grade", "Vacuum sealed"],
      "Enjoy as they are, with milk, or chopped into desserts.",
    ),
    videoUrl: null,
    origin: "Saudi Arabia",
    featured: true,
    sold: 760,
    packs: [pack("500g", 1100, null, 600), pack("1kg", 2200, null, 1100)],
    related: ["medjool-dates", "sukkari-dates"],
    together: ["almonds"],
  },
  {
    slug: "medjool-dates",
    name: "Medjool Dates (Jumbo)",
    nameLocal: "মেডজুল খেজুর",
    category: "dates",
    brandId: 4,
    art: "dates",
    badges: ["new-arrival"],
    short: "Large, caramel-sweet Medjool dates.",
    description: about(
      "Big, fleshy and juicy, Medjool dates taste like caramel and make an impressive gift box.",
      ["Jumbo size", "Naturally sweet", "Great for gifting"],
      "Stuff with nuts or cream cheese, or blend into shakes.",
    ),
    videoUrl: null,
    origin: "Egypt",
    featured: false,
    sold: 300,
    packs: [pack("1kg", 2500, null, 1100)],
    related: ["ajwa-dates", "sukkari-dates"],
    together: [],
  },
  {
    slug: "sukkari-dates",
    name: "Sukkari Dates",
    nameLocal: "সুক্কারি খেজুর",
    category: "dates",
    brandId: 4,
    art: "dates",
    badges: [],
    short: "Golden, melt-in-the-mouth Sukkari dates.",
    description: about(
      "Sukkari means 'sugary', and these golden dates live up to the name with a soft, crumbly texture.",
      ["Premium Qassim harvest", "Soft and sweet", "Family pack available"],
      "Perfect for iftar or with coffee.",
    ),
    videoUrl: null,
    origin: "Saudi Arabia",
    featured: false,
    sold: 280,
    packs: [pack("1kg", 1500, null, 1100), pack("3kg", 4500, null, 3200, 12)],
    related: ["ajwa-dates", "medjool-dates"],
    together: [],
  },
  {
    slug: "cashew-nuts",
    name: "Cashew Nuts",
    nameLocal: "কাজু বাদাম",
    category: "nuts-seeds",
    brandId: 3,
    art: "nuts",
    badges: [],
    short: "Whole, crunchy cashews — medium size.",
    description: about(
      "Whole cashews, lightly dried for crunch and packed fresh.",
      ["Whole kernels, no broken pieces", "No salt or oil added", "Resealable pack"],
      "Snack on them, add to curries, or roast with a pinch of salt.",
    ),
    videoUrl: null,
    origin: "Vietnam",
    featured: true,
    sold: 520,
    packs: [pack("500g", 1050, null, 550), pack("1kg", 2000, null, 1050)],
    related: ["almonds", "chia-seeds"],
    together: ["almonds"],
  },
  {
    slug: "almonds",
    name: "Almonds",
    nameLocal: "কাঠ বাদাম",
    category: "nuts-seeds",
    brandId: 3,
    art: "nuts",
    badges: [],
    short: "Californian almonds, rich in protein and vitamin E.",
    description: about(
      "Plump Californian almonds — soak overnight for an easy daily habit.",
      ["High in protein and fibre", "Natural, unsalted", "Fresh stock"],
      "Eat 5–6 soaked almonds every morning or blend into milk.",
    ),
    videoUrl: null,
    origin: "USA",
    featured: true,
    sold: 610,
    packs: [pack("500g", 850, null, 550), pack("1kg", 1600, null, 1050)],
    related: ["cashew-nuts", "chia-seeds"],
    together: ["cashew-nuts"],
  },
  {
    slug: "chia-seeds",
    name: "Chia Seeds",
    nameLocal: "চিয়া সিড",
    category: "nuts-seeds",
    brandId: 3,
    art: "seeds",
    badges: ["organic"],
    short: "Organic chia seeds for puddings and smoothies.",
    description: about(
      "Tiny seeds packed with omega-3 and fibre that swell into a gel when soaked.",
      ["Certified organic", "High in omega-3", "Keeps you full longer"],
      "Soak a tablespoon in water or milk for 20 minutes, then add to drinks or desserts.",
    ),
    videoUrl: null,
    origin: "Mexico",
    featured: false,
    sold: 240,
    packs: [pack("250g", 300, null, 280), pack("500g", 560, null, 540)],
    related: ["almonds", "moringa-powder"],
    together: [],
  },
  {
    slug: "turmeric-powder",
    name: "Turmeric Powder",
    nameLocal: "হলুদ গুঁড়া",
    category: "spices",
    brandId: 2,
    art: "spice",
    badges: [],
    short: "Bright, earthy turmeric ground from sun-dried roots.",
    description: about(
      "Sun-dried turmeric roots ground fresh in small batches, with nothing added for colour.",
      ["No artificial colour", "Freshly ground", "Strong aroma"],
      "Use in curries, rice and golden milk.",
    ),
    videoUrl: null,
    origin: "Bangladesh",
    featured: false,
    sold: 330,
    packs: [pack("200g", 180, null, 220), pack("500g", 420, null, 520)],
    related: ["cumin-powder", "shahi-masala-combo"],
    together: ["cumin-powder"],
  },
  {
    slug: "cumin-powder",
    name: "Cumin (Jira) Powder",
    nameLocal: "জিরা গুঁড়া",
    category: "spices",
    brandId: 2,
    art: "spice",
    badges: ["new-arrival"],
    short: "Roasted cumin, ground fine for curries and raita.",
    description: about(
      "Lightly roasted before grinding to bring out cumin's warm, nutty flavour.",
      ["Roasted then ground", "Pure — no fillers", "Airtight pouch"],
      "Add to curries, chutneys, raita and lentils.",
    ),
    videoUrl: null,
    origin: "Bangladesh",
    featured: false,
    sold: 260,
    packs: [pack("250g", 450, null, 270), pack("500g", 880, null, 520)],
    related: ["turmeric-powder", "shahi-masala-combo"],
    together: ["turmeric-powder"],
  },
  {
    slug: "shahi-masala-combo",
    name: "Shahi Masala Combo",
    nameLocal: "শাহী মসলা কম্বো",
    category: "spices",
    brandId: 2,
    art: "spice",
    badges: ["offer"],
    short: "Five essential whole-spice blends for festive cooking.",
    description: about(
      "A ready combo of garam masala, biryani masala, kala bhuna masala, panch phoron and cumin — everything for a festive table.",
      ["Five blends in one box", "Saves ৳100 vs buying separately", "Freshly packed"],
      "Follow the recipe card inside each pack.",
    ),
    videoUrl: null,
    origin: "Bangladesh",
    featured: true,
    sold: 190,
    packs: [pack("Combo pack", 1600, 1700, 1300)],
    related: ["turmeric-powder", "cumin-powder"],
    together: [],
  },
  {
    slug: "green-tea",
    name: "Hill Garden Green Tea",
    nameLocal: "গ্রিন টি",
    category: "beverage",
    brandId: 5,
    art: "tea",
    badges: [],
    short: "Whole-leaf green tea from Sylhet's hill gardens.",
    description: about(
      "Tender leaves picked in spring and pan-fired the same day for a clean, grassy cup.",
      ["Whole leaf", "Rich in antioxidants", "Light and refreshing"],
      "Steep a teaspoon in water just off the boil for 2–3 minutes.",
    ),
    videoUrl: null,
    origin: "Sylhet, Bangladesh",
    featured: false,
    sold: 150,
    packs: [pack("100g", 350, null, 150), pack("250g", 800, null, 320)],
    related: ["moringa-powder"],
    together: [],
  },
  {
    slug: "red-rice",
    name: "Red Rice (Lal Chal)",
    nameLocal: "লাল চাল",
    category: "rice",
    brandId: 2,
    art: "rice",
    badges: [],
    short: "Unpolished red rice with its natural bran intact.",
    description: about(
      "Unpolished deshi red rice keeps its bran layer, giving a nutty taste and more fibre.",
      ["Unpolished, high fibre", "Low glycaemic", "Farm sourced"],
      "Rinse well and cook with 1:2.5 rice to water.",
    ),
    videoUrl: null,
    origin: "Bangladesh",
    featured: false,
    sold: 200,
    packs: [pack("5kg", 675, null, 5100, 25)],
    related: ["masoor-dal"],
    together: ["masoor-dal"],
  },
  {
    slug: "masoor-dal",
    name: "Masoor Dal",
    nameLocal: "মসুর ডাল",
    category: "flours-lentils",
    brandId: 2,
    art: "lentil",
    badges: [],
    short: "Small, fast-cooking deshi masoor lentils.",
    description: about(
      "Deshi masoor dal — small grains that cook quickly and taste the way dal should.",
      ["Cleaned and sorted", "Deshi variety", "Protein rich"],
      "Soak for 15 minutes, then boil with turmeric and salt.",
    ),
    videoUrl: null,
    origin: "Bangladesh",
    featured: false,
    sold: 340,
    packs: [pack("1kg", 170, null, 1050)],
    related: ["red-rice"],
    together: [],
  },
  {
    slug: "moringa-powder",
    name: "Moringa Leaf Powder",
    nameLocal: "সজনে পাতার গুঁড়া",
    category: "organic",
    brandId: 3,
    art: "organic",
    badges: ["organic", "new-arrival"],
    short: "Shade-dried moringa leaves, finely powdered.",
    description: about(
      "Young moringa leaves dried in the shade to keep their colour and nutrients.",
      ["Certified organic", "Iron and vitamin rich", "Shade dried"],
      "Stir a teaspoon into smoothies, soups or warm water.",
    ),
    videoUrl: null,
    origin: "Bangladesh",
    featured: false,
    sold: 120,
    packs: [pack("100g", 400, null, 130)],
    related: ["chia-seeds", "green-tea"],
    together: [],
  },
];

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const productSlug = (seed: Seed, p: Pack) => (seed.packs.length > 1 && p.label ? `${seed.slug}-${slugify(p.label)}` : seed.slug);

/** Seed slug → slug of its first (smallest) pack, for related / together links. */
const leadSlug = new Map(seeds.map((seed) => [seed.slug, productSlug(seed, seed.packs[0])]));

export const products: MockProduct[] = seeds.flatMap((seed) => {
  const { packs, ...rest } = seed;
  const slugs = packs.map((p) => productSlug(seed, p));
  return packs.map((p, position) => ({
    ...rest,
    id: 0,
    slug: slugs[position],
    sku: `${seed.slug.toUpperCase().replace(/-/g, "").slice(0, 8)}-${position + 1}`,
    packLabel: p.label,
    packSize: p.packSize,
    packUnit: p.packUnit,
    weightG: p.weightG,
    price: p.price,
    compareAt: p.compareAt,
    stock: p.stock,
    badges: p.compareAt && p.compareAt > p.price ? rest.badges : rest.badges.filter((b) => b !== "offer"),
    sold: Math.round(seed.sold / (position + 1)),
    // Other pack sizes of the same line first, then the seed's related lines.
    related: [...slugs.filter((_, i) => i !== position), ...seed.related.map((r) => leadSlug.get(r) ?? r)],
    together: seed.together.map((t) => leadSlug.get(t) ?? t),
  }));
}).map((product, index) => ({ ...product, id: index + 1 }));

export const banners: Banner[] = [
  { bannerId: 1, title: "Pure honey, straight from the forest", imageUrl: "/banners/hero-honey.svg", mobileImageUrl: null, linkUrl: "/products?category=honey", placement: "home_hero" },
  { bannerId: 2, title: "Cold-pressed oils & gawa ghee", imageUrl: "/banners/hero-oil.svg", mobileImageUrl: null, linkUrl: "/products?category=oil-ghee", placement: "home_hero" },
  { bannerId: 3, title: "Premium dates for every season", imageUrl: "/banners/hero-dates.svg", mobileImageUrl: null, linkUrl: "/products?category=dates", placement: "home_hero" },
  { bannerId: 4, title: "Free delivery over ৳3,000", imageUrl: "/banners/side-delivery.svg", mobileImageUrl: null, linkUrl: "/products", placement: "home_middle" },
  { bannerId: 5, title: "Organic picks", imageUrl: "/banners/side-organic.svg", mobileImageUrl: null, linkUrl: "/products?category=organic", placement: "home_middle" },
];

export const testimonials: Testimonial[] = [
  { name: "Nusrat J.", designation: "Teacher", message: "The mustard oil smells exactly like the one my grandmother used. Delivery in Dhaka was next day.", photoUrl: null },
  { name: "Arif H.", designation: "Software engineer", message: "I order honey and dates every month. Packaging is solid and the quality has been consistent.", photoUrl: null },
  { name: "Sadia R.", designation: "Homemaker", message: "Ghee is rich and grainy — my family finished the first jar in a week. Already reordered.", photoUrl: null },
  { name: "Tanvir A.", designation: "Doctor", message: "Finally a shop where I trust the labels. Customer support answered on WhatsApp within minutes.", photoUrl: null },
];

export const reviewSeed: Record<string, Review[]> = {
  "sundarban-honey-500g": [
    { reviewId: "r1", reviewerName: "Farzana K.", rating: 5, isRecommended: true, comment: "Thin, aromatic and clearly raw. Will buy the 1kg next time.", images: [], isVerifiedPurchase: true, createdAt: "2026-10-18T09:20:00Z" },
    { reviewId: "r2", reviewerName: "Mahmud S.", rating: 4, isRecommended: true, comment: "Good taste. Delivery took two days to Chattogram.", images: [], isVerifiedPurchase: true, createdAt: "2026-09-30T14:05:00Z" },
  ],
  "gawa-ghee-500g": [
    { reviewId: "r3", reviewerName: "Shirin A.", rating: 5, isRecommended: true, comment: "Authentic gawa ghee, lovely aroma.", images: [], isVerifiedPurchase: true, createdAt: "2026-10-02T11:00:00Z" },
  ],
};

/** Demo customer for mock mode only — see web/README.md. */
export const demoCustomer = {
  fullName: "Demo Customer",
  mobile: "01700000001",
  email: "demo@thinkcart.test",
  password: "demo1234",
};
