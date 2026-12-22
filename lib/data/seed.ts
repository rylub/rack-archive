export type SeedBrand = {
  id: string;
  name: string;
  slug: string;
  category: string;
  priceRange: "Budget" | "Mid" | "Premium" | "Luxury";
  origin: string;
  rating: number;
  ratingCount: number;
  followers: number;
  description: string;
  tags: string[];
};

export type SeedDrop = {
  id: string;
  brandId: string;
  brandName: string;
  name: string;
  date: string;
  type: "Seasonal" | "Collab" | "Limited" | "Restock" | "Sale";
};

export const SEED_BRANDS: SeedBrand[] = [
  {
    id: "supreme",
    name: "Supreme",
    slug: "supreme",
    category: "Streetwear",
    priceRange: "Premium",
    origin: "USA",
    rating: 4.5,
    ratingCount: 12840,
    followers: 48200,
    description: "New York's most iconic skate-turned-streetwear label. Known for limited weekly drops and high-profile collabs.",
    tags: ["Skate", "Limited", "NYC", "Collab"],
  },
  {
    id: "arcteryx",
    name: "Arc'teryx",
    slug: "arcteryx",
    category: "Technical",
    priceRange: "Premium",
    origin: "Canada",
    rating: 4.8,
    ratingCount: 9230,
    followers: 31400,
    description: "The gold standard of technical outerwear. Built for alpinists, adopted by the city.",
    tags: ["Technical", "Outdoor", "Gore-Tex", "Canadian"],
  },
  {
    id: "acne-studios",
    name: "Acne Studios",
    slug: "acne-studios",
    category: "Contemporary",
    priceRange: "Premium",
    origin: "Sweden",
    rating: 4.3,
    ratingCount: 7810,
    followers: 22600,
    description: "Stockholm's answer to Parisian chic. Effortlessly cool with a Scandinavian edge.",
    tags: ["Scandinavian", "Minimalist", "Denim", "RTW"],
  },
  {
    id: "rick-owens",
    name: "Rick Owens",
    slug: "rick-owens",
    category: "Designer",
    priceRange: "Luxury",
    origin: "USA/Italy",
    rating: 4.6,
    ratingCount: 6420,
    followers: 19800,
    description: "Dark, sculptural, and utterly singular. Rick Owens rewrote the language of avant-garde fashion.",
    tags: ["Avant-garde", "Dark", "Sculptural", "Leather"],
  },
  {
    id: "new-balance",
    name: "New Balance",
    slug: "new-balance",
    category: "Sportswear",
    priceRange: "Mid",
    origin: "USA",
    rating: 4.4,
    ratingCount: 15600,
    followers: 52100,
    description: "From Boston factory floors to global fashion stages. The 990 changed everything.",
    tags: ["Running", "Made in USA", "Collab", "Lifestyle"],
  },
  {
    id: "stone-island",
    name: "Stone Island",
    slug: "stone-island",
    category: "Technical",
    priceRange: "Premium",
    origin: "Italy",
    rating: 4.7,
    ratingCount: 8900,
    followers: 27300,
    description: "Italian craftmanship meets experimental fabric treatment. The badge earns its reputation.",
    tags: ["Italian", "Technical", "Dye", "Badge"],
  },
  {
    id: "margiela",
    name: "Maison Margiela",
    slug: "margiela",
    category: "Designer",
    priceRange: "Luxury",
    origin: "Belgium/France",
    rating: 4.5,
    ratingCount: 5280,
    followers: 17400,
    description: "Deconstructivist fashion from the master of anonymity. The white label speaks for itself.",
    tags: ["Deconstructed", "Artisanal", "Belgian", "Tabis"],
  },
  {
    id: "carhartt-wip",
    name: "Carhartt WIP",
    slug: "carhartt-wip",
    category: "Streetwear",
    priceRange: "Mid",
    origin: "USA/Europe",
    rating: 4.2,
    ratingCount: 11200,
    followers: 38700,
    description: "Workwear DNA filtered through European street culture. A staple that never overstays its welcome.",
    tags: ["Workwear", "Denim", "European", "Skate"],
  },
  {
    id: "wales-bonner",
    name: "Wales Bonner",
    slug: "wales-bonner",
    category: "Designer",
    priceRange: "Luxury",
    origin: "UK",
    rating: 4.6,
    ratingCount: 3140,
    followers: 11200,
    description: "Grace Wales Bonner fuses Afro-Atlantic culture with European tailoring. A singular, essential voice.",
    tags: ["Cultural", "Tailoring", "British", "Heritage"],
  },
  {
    id: "salomon",
    name: "Salomon",
    slug: "salomon",
    category: "Technical",
    priceRange: "Mid",
    origin: "France",
    rating: 4.3,
    ratingCount: 6700,
    followers: 21500,
    description: "Mountain performance that crossed over. The XT-6 is the shoe of the decade.",
    tags: ["Trail", "Outdoor", "French", "Gorpcore"],
  },
  {
    id: "apc",
    name: "A.P.C.",
    slug: "apc",
    category: "Contemporary",
    priceRange: "Mid",
    origin: "France",
    rating: 4.1,
    ratingCount: 8300,
    followers: 24100,
    description: "French minimalism at its most wearable. Raw denim that shapes to your body over time.",
    tags: ["French", "Minimalist", "Denim", "Essentials"],
  },
  {
    id: "palace",
    name: "Palace",
    slug: "palace",
    category: "Streetwear",
    priceRange: "Mid",
    origin: "UK",
    rating: 4.3,
    ratingCount: 9800,
    followers: 33200,
    description: "South London's finest export. Irreverent graphics and skate roots with global appeal.",
    tags: ["Skate", "British", "Graphic", "Drop"],
  },
];

export const SEED_DROPS: SeedDrop[] = [
  // Placeholder schedule — illustrative, not real release dates.
  { id: "d1", brandId: "supreme", brandName: "Supreme", name: "Winter Week 16", date: "2026-12-10", type: "Seasonal" },
  { id: "d2", brandId: "palace", brandName: "Palace", name: "Palace x Umbro", date: "2026-12-12", type: "Collab" },
  { id: "d3", brandId: "new-balance", brandName: "New Balance", name: "990v6 'Grey Day'", date: "2026-12-18", type: "Limited" },
  { id: "d4", brandId: "salomon", brandName: "Salomon", name: "XT-6 'Midnight' Restock", date: "2027-01-08", type: "Restock" },
  { id: "d5", brandId: "carhartt-wip", brandName: "Carhartt WIP", name: "Carhartt x Awake NY", date: "2027-01-15", type: "Collab" },
  { id: "d6", brandId: "margiela", brandName: "Maison Margiela", name: "Artisanal SS27", date: "2027-01-22", type: "Seasonal" },
  { id: "d7", brandId: "stone-island", brandName: "Stone Island", name: "Spring/Summer 2027", date: "2027-02-05", type: "Seasonal" },
  { id: "d8", brandId: "arcteryx", brandName: "Arc'teryx", name: "Veilance Spring 2027", date: "2027-02-12", type: "Seasonal" },
  { id: "d9", brandId: "rick-owens", brandName: "Rick Owens", name: "Mainline SS27 Delivery", date: "2027-01-29", type: "Seasonal" },
  { id: "d10", brandId: "acne-studios", brandName: "Acne Studios", name: "Face Collection Restock", date: "2026-12-15", type: "Restock" },
  { id: "d11", brandId: "wales-bonner", brandName: "Wales Bonner", name: "Wales Bonner x adidas", date: "2027-02-19", type: "Collab" },
  { id: "d12", brandId: "apc", brandName: "A.P.C.", name: "Winter Sale", date: "2026-12-26", type: "Sale" },
];

export const CAT_COLORS: Record<string, string> = {
  Streetwear:   "#f97316",
  Luxury:       "#eab308",
  Contemporary: "#6366f1",
  Sportswear:   "#22c55e",
  Technical:    "#06b6d4",
  Denim:        "#3b82f6",
  Designer:     "#a855f7",
  Workwear:     "#d97706",
};

export const DROP_COLORS: Record<string, string> = {
  Seasonal: "#6366f1",
  Collab:   "#f97316",
  Limited:  "#a855f7",
  Restock:  "#22c55e",
  Sale:     "#ef4444",
};
