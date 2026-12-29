// Brand facts: where the clothes are mostly made, and a sustainability estimate.
//
// These are Rack Archive ESTIMATES from public information (brand reports,
// certifications such as B Corp or Fair Wear, repair programmes, where production
// happens). They are not audits or certifications, and the app labels them as
// estimates everywhere they appear. Correct them here: pages read this file, so a
// deploy is enough. (`npm run db:seed` also copies them to the database.)
//
// Facts with a link to check live in `fact-sources.ts` and are shown instead of these.
//
// ecoScore scale:
//   1  little public sign of effort, very high volume
//   2  some programmes or targets, limited transparency
//   3  real, published effort (supplier lists, recycled or preferred materials,
//      durable small-batch making), but no strong third-party standard
//   4  strong third-party standards (Fair Wear, bluesign) or lifetime repair
//   5  leading: certified (e.g. B Corp, Fair Trade) with repair and resale built in
//
// Rules on top of that, checked in tests/facts.test.ts:
//   - Fast fashion never gets more than FAST_FASHION_CAP, however much it publishes: volume is the problem.
//   - No more than 2 with no published supplier list (a zero for traceability in `fact-sources.ts`).
//   - 1 with a score of 0% in the same index.
export const FAST_FASHION_CAP = 2;

export type Facts = { madeIn: string; eco: 1 | 2 | 3 | 4 | 5; note: string };

/** Brands whose model is fast fashion: rapid trend turnover, very high volume, low prices. */
export const FAST_FASHION = new Set([
  "zara", "hm", "uniqlo", "shein", "primark", "mango", "bershka", "pull-bear", "asos", "boohoo", "fashion-nova",
]);

export const FACTS: Record<string, Facts> = {
  // ── Streetwear ──────────────────────────────────────
  supreme: { madeIn: "USA, Canada, China", eco: 2, note: "Limited releases, but little published on sourcing or materials." },
  palace: { madeIn: "Portugal, Turkey, China", eco: 2, note: "Small drops; no public sustainability reporting." },
  stussy: { madeIn: "China, USA", eco: 2, note: "No public supplier list or targets." },
  "carhartt-wip": { madeIn: "Asia, Europe", eco: 2, note: "Some organic cotton; limited supply-chain disclosure." },
  noah: { madeIn: "Portugal, Italy, USA, Japan", eco: 4, note: "Publishes its factories and materials; buys less, made to last." },
  "golf-wang": { madeIn: "China, USA", eco: 1, note: "Nothing published on sourcing or materials." },
  assc: { madeIn: "China, USA", eco: 1, note: "Nothing published on sourcing or materials." },
  kith: { madeIn: "Portugal, China, USA", eco: 2, note: "High release volume; little public reporting." },
  ald: { madeIn: "Portugal, Italy, Japan", eco: 2, note: "European and Japanese makers; no formal reporting." },
  "brain-dead": { madeIn: "USA, China", eco: 2, note: "Small runs; no public reporting." },
  corteiz: { madeIn: "Not publicly disclosed", eco: 2, note: "Very limited drops; nothing published on sourcing." },
  pleasures: { madeIn: "USA, China", eco: 2, note: "Small runs; no public reporting." },
  bape: { madeIn: "Japan, China", eco: 2, note: "No public sustainability reporting." },
  neighborhood: { madeIn: "Japan", eco: 2, note: "Made largely in Japan; no public reporting." },
  "human-made": { madeIn: "Japan", eco: 2, note: "Made largely in Japan; no public reporting." },
  kapital: { madeIn: "Japan", eco: 3, note: "Small-batch, hand-finished pieces made in Okayama." },
  needles: { madeIn: "Japan", eco: 3, note: "Made in Japan in small runs." },
  wtaps: { madeIn: "Japan", eco: 2, note: "Made largely in Japan; no public reporting." },
  mastermind: { madeIn: "Japan", eco: 2, note: "Made in Japan; no public reporting." },
  visvim: { madeIn: "Japan", eco: 3, note: "Natural dyes and traditional techniques; small runs." },

  // ── Luxury ──────────────────────────────────────────
  prada: { madeIn: "Italy", eco: 3, note: "Re-Nylon recycled nylon; publishes sustainability reports." },
  balenciaga: { madeIn: "Italy, Portugal", eco: 3, note: "Part of Kering, which reports environmental impact in detail." },
  bottega: { madeIn: "Italy", eco: 3, note: "Kering group reporting; artisanal Italian leatherwork." },
  loewe: { madeIn: "Spain, Italy", eco: 3, note: "LVMH group reporting; leather from audited tanneries." },
  gucci: { madeIn: "Italy", eco: 3, note: "Kering group reporting and published targets." },
  lv: { madeIn: "France, Italy, Spain, USA", eco: 2, note: "LVMH group reporting; leather goods built to last." },
  dior: { madeIn: "France, Italy", eco: 2, note: "LVMH group reporting." },
  moncler: { madeIn: "Romania, Moldova, Italy", eco: 2, note: "Traceable certified down; publishes targets." },
  valentino: { madeIn: "Italy", eco: 2, note: "Some reporting; limited supply-chain detail." },
  "saint-laurent": { madeIn: "Italy, France", eco: 3, note: "Kering group reporting." },
  celine: { madeIn: "Italy, France", eco: 2, note: "LVMH group reporting." },
  givenchy: { madeIn: "Italy, France", eco: 3, note: "LVMH group reporting." },
  fendi: { madeIn: "Italy", eco: 3, note: "LVMH group reporting." },
  hermes: { madeIn: "France", eco: 3, note: "Mostly made in its own French workshops; repairs for life." },
  burberry: { madeIn: "UK, Italy", eco: 2, note: "Publishes targets; trench coats still made in Yorkshire." },
  versace: { madeIn: "Italy", eco: 2, note: "Some group-level reporting." },
  "tom-ford": { madeIn: "Italy", eco: 2, note: "Little public sustainability reporting." },
  brunello: { madeIn: "Italy", eco: 2, note: "Made in Umbria; publishes reports; long-lasting cashmere." },
  zegna: { madeIn: "Italy", eco: 3, note: "Owns its wool mills; traceable fibres." },
  "loro-piana": { madeIn: "Italy", eco: 3, note: "Owns its mills; traceable cashmere and vicuña." },

  // ── Contemporary ────────────────────────────────────
  "acne-studios": { madeIn: "Europe, Asia", eco: 3, note: "Publishes its supplier list; Fair Wear member." },
  apc: { madeIn: "Europe, Asia", eco: 3, note: "Butler resale of worn A.P.C. denim; some reporting." },
  cos: { madeIn: "Asia, Europe", eco: 3, note: "Part of H&M Group; publishes supplier lists." },
  toteme: { madeIn: "Europe, Asia", eco: 2, note: "Some material targets; limited disclosure." },
  ami: { madeIn: "Europe", eco: 2, note: "Limited public reporting." },
  "maison-kitsune": { madeIn: "Europe, Asia", eco: 2, note: "Limited public reporting." },
  jacquemus: { madeIn: "Europe", eco: 2, note: "Limited public reporting." },
  "isabel-marant": { madeIn: "Europe, Asia", eco: 2, note: "Some material targets." },
  sandro: { madeIn: "Europe, Asia", eco: 2, note: "SMCP group reporting." },
  "rag-bone": { madeIn: "USA, Asia", eco: 2, note: "Some denim recycling; limited disclosure." },
  theory: { madeIn: "Asia, Europe", eco: 2, note: "Fast Retailing group; some reporting." },
  vince: { madeIn: "Asia", eco: 2, note: "Limited public reporting." },
  reiss: { madeIn: "Europe, Asia", eco: 2, note: "Limited public reporting." },
  sunspel: { madeIn: "England, Europe", eco: 3, note: "Still makes in its Long Eaton factory; durable basics." },
  "margaret-howell": { madeIn: "UK, Europe", eco: 3, note: "Much made in Britain; long-lasting design." },
  "oliver-spencer": { madeIn: "UK, Portugal", eco: 3, note: "British and European makers; organic fabrics." },
  "john-smedley": { madeIn: "England", eco: 4, note: "Knitted in its own Derbyshire mill since 1784." },
  nn07: { madeIn: "Europe, Asia", eco: 2, note: "Some material targets." },
  "passage-du-nord": { madeIn: "Europe, Asia", eco: 3, note: "Publishes factories; recycled and preferred materials." },
  "and-other-stories": { madeIn: "Asia, Europe", eco: 2, note: "Part of H&M Group; group-level reporting." },

  // ── Sportswear ──────────────────────────────────────
  nike: { madeIn: "Vietnam, China, Indonesia", eco: 3, note: "Publishes factory list and targets; vast volume." },
  adidas: { madeIn: "Vietnam, Indonesia, China", eco: 3, note: "Publishes supplier list; recycled polyester targets." },
  "new-balance": { madeIn: "Asia, USA, UK", eco: 3, note: "Some shoes still made in US and UK factories." },
  asics: { madeIn: "Vietnam, Indonesia, China", eco: 3, note: "Publishes factories and carbon targets." },
  puma: { madeIn: "Vietnam, Cambodia, China", eco: 3, note: "Publishes supplier list and targets." },
  salomon: { madeIn: "Vietnam, China", eco: 2, note: "Some recyclable-shoe projects; limited disclosure." },
  "on-running": { madeIn: "Vietnam, Indonesia", eco: 3, note: "Publishes targets; recycling subscription trial." },
  saucony: { madeIn: "Asia", eco: 2, note: "Group-level reporting." },
  hoka: { madeIn: "Vietnam, China", eco: 2, note: "Group-level reporting." },
  reebok: { madeIn: "Asia", eco: 1, note: "Limited public reporting since the sale by Adidas." },
  vans: { madeIn: "Asia", eco: 3, note: "VF group reporting." },
  converse: { madeIn: "Asia", eco: 3, note: "Nike group reporting." },
  jordan: { madeIn: "Vietnam, China, Indonesia", eco: 3, note: "Nike group reporting and factory list." },
  "sporty-rich": { madeIn: "Not publicly disclosed", eco: 2, note: "Limited public reporting." },
  "reigning-champ": { madeIn: "Canada", eco: 3, note: "Much made in its own Vancouver factory." },
  "ten-thousand": { madeIn: "Asia", eco: 2, note: "Limited public reporting." },
  satisfy: { madeIn: "Europe", eco: 2, note: "Limited public reporting." },
  "outdoor-voices": { madeIn: "Asia", eco: 2, note: "Limited public reporting." },
  mizuno: { madeIn: "Asia, Japan", eco: 2, note: "Some reporting." },

  // ── Technical ───────────────────────────────────────
  arcteryx: { madeIn: "Vietnam, China, Bangladesh", eco: 3, note: "bluesign materials, repairs and ReBird resale." },
  patagonia: { madeIn: "Vietnam, Sri Lanka, other", eco: 5, note: "B Corp and Fair Trade Certified; Worn Wear repair and resale." },
  "north-face": { madeIn: "Asia", eco: 3, note: "VF group reporting; Renewed resale programme." },
  "stone-island": { madeIn: "Italy, Europe", eco: 3, note: "Garment-dyed in Italy; publishes reports." },
  acronym: { madeIn: "Not publicly disclosed", eco: 2, note: "Small runs of long-lasting technical pieces." },
  "and-wander": { madeIn: "Japan, Asia", eco: 2, note: "Limited public reporting." },
  gramicci: { madeIn: "Asia", eco: 2, note: "Some organic cotton." },
  norrona: { madeIn: "Asia, Europe", eco: 4, note: "Fair Wear member; repairs and bluesign materials." },
  mammut: { madeIn: "Asia, Europe", eco: 4, note: "Fair Wear member; publishes targets." },
  fjallraven: { madeIn: "Asia, Europe", eco: 4, note: "Repairable G-1000; traceable down and wool." },
  "snow-peak": { madeIn: "Japan, Asia", eco: 3, note: "Lifetime repair on gear; some reporting." },
  montbell: { madeIn: "Japan, Asia", eco: 3, note: "Long-lasting gear; repair service." },
  roa: { madeIn: "Italy, Asia", eco: 2, note: "Limited public reporting." },
  cotopaxi: { madeIn: "Asia", eco: 5, note: "Certified B Corp; remnant-fabric lines." },
  klattermusen: { madeIn: "Asia, Europe", eco: 4, note: "Long-standing focus on durable, repairable gear." },
  "pas-normal": { madeIn: "Europe", eco: 2, note: "Limited public reporting." },
  "district-vision": { madeIn: "Asia, Europe", eco: 2, note: "Limited public reporting." },
  tracksmith: { madeIn: "Asia, Europe, USA", eco: 3, note: "Publishes factories; merino and durable kit." },

  // ── Denim ───────────────────────────────────────────
  levis: { madeIn: "Asia, Mexico, other", eco: 3, note: "Water<Less finishing; publishes supplier list." },
  nudie: { madeIn: "Europe, India", eco: 4, note: "Free repairs for life; organic cotton; Fair Wear member." },
  edwin: { madeIn: "Japan, Asia", eco: 2, note: "Limited public reporting." },
  "naked-famous": { madeIn: "Canada", eco: 3, note: "Sewn in Canada from Japanese fabric." },
  orslow: { madeIn: "Japan", eco: 3, note: "Small-batch denim sewn in Japan." },
  "polo-ralph": { madeIn: "Asia, other", eco: 3, note: "Publishes targets and reports." },
  wrangler: { madeIn: "Asia, Mexico", eco: 2, note: "Regenerative cotton programmes; group reporting." },
  lee: { madeIn: "Asia", eco: 2, note: "Group-level reporting." },
  "iron-heart": { madeIn: "Japan", eco: 3, note: "Heavyweight denim made in Japan to last decades." },
  "oni-denim": { madeIn: "Japan", eco: 3, note: "Small-batch denim made in Japan." },
  "rogue-territory": { madeIn: "USA", eco: 3, note: "Cut and sewn in Los Angeles." },
  "studio-dartisan": { madeIn: "Japan", eco: 3, note: "Small-batch denim made in Japan." },
  diesel: { madeIn: "Europe, Asia", eco: 2, note: "Some recycled-denim lines; group reporting." },
  "ag-jeans": { madeIn: "USA, Mexico", eco: 3, note: "Made in Los Angeles; water-saving finishing." },
  "3x1": { madeIn: "USA", eco: 3, note: "Made to order and in small runs in New York." },
  "left-field": { madeIn: "USA", eco: 3, note: "Made in the USA in small runs." },

  // ── Designer ────────────────────────────────────────
  "rick-owens": { madeIn: "Italy", eco: 3, note: "Made in its own factory in Concordia, Italy." },
  cdg: { madeIn: "Japan, Europe", eco: 2, note: "Little public reporting." },
  yohji: { madeIn: "Japan", eco: 2, note: "Made largely in Japan; little public reporting." },
  margiela: { madeIn: "Italy", eco: 2, note: "OTB group reporting." },
  "raf-simons": { madeIn: "Italy, Europe", eco: 2, note: "Label closed in 2023; little public reporting." },
  dries: { madeIn: "Europe, India", eco: 2, note: "Puig group reporting." },
  "jw-anderson": { madeIn: "Europe", eco: 2, note: "Limited public reporting." },
  "wales-bonner": { madeIn: "Europe", eco: 2, note: "Limited public reporting." },
  "craig-green": { madeIn: "Europe", eco: 2, note: "Limited public reporting." },
  "thom-browne": { madeIn: "Italy, USA", eco: 2, note: "Ermenegildo Zegna group reporting." },
  "jil-sander": { madeIn: "Italy", eco: 2, note: "OTB group reporting." },
  lemaire: { madeIn: "Europe, Asia", eco: 2, note: "Limited public reporting." },
  "issey-miyake": { madeIn: "Japan", eco: 3, note: "Made in Japan; long-lasting pleated textiles." },
  sacai: { madeIn: "Japan", eco: 2, note: "Little public reporting." },
  undercover: { madeIn: "Japan", eco: 2, note: "Little public reporting." },
  "vivienne-westwood": { madeIn: "Italy, UK, other", eco: 3, note: "Publishes targets; long a campaigner for buying less." },
  "alexander-mcqueen": { madeIn: "Italy", eco: 3, note: "Kering group reporting." },
  "paul-smith": { madeIn: "Europe, Asia", eco: 2, note: "Some reporting." },
  kenzo: { madeIn: "Europe, Asia", eco: 3, note: "LVMH group reporting." },

  // ── Workwear ────────────────────────────────────────
  dickies: { madeIn: "Asia, Mexico", eco: 2, note: "VF group reporting." },
  carhartt: { madeIn: "USA, Mexico, Asia", eco: 2, note: "Some US-made lines; limited disclosure." },
  "red-wing": { madeIn: "USA", eco: 4, note: "Made in Minnesota; boots built to be resoled for decades." },
  filson: { madeIn: "USA, Asia", eco: 3, note: "Much made in Seattle; repairs and long guarantees." },
  "engineered-garments": { madeIn: "USA, Japan", eco: 3, note: "Much made in New York." },
  "nigel-cabourn": { madeIn: "UK, Japan", eco: 3, note: "Durable, vintage-inspired pieces made in Britain and Japan." },
  corridor: { madeIn: "USA, India", eco: 3, note: "Small runs; handwoven and natural fabrics." },
  drakes: { madeIn: "England, Europe", eco: 3, note: "Ties and shirts made in London and Europe." },
  "universal-works": { madeIn: "UK, Portugal", eco: 3, note: "British and Portuguese makers; durable workwear." },
  "buzz-ricksons": { madeIn: "Japan", eco: 3, note: "Exacting reproductions made in Japan." },
  "sugar-cane": { madeIn: "Japan", eco: 3, note: "Denim made in Japan; long-lasting." },
  tenderloin: { madeIn: "Japan", eco: 2, note: "Made in Japan; little public reporting." },
  warehouse: { madeIn: "Japan", eco: 3, note: "Small-batch reproductions made in Japan." },
  "real-mccoys": { madeIn: "Japan", eco: 3, note: "Small-batch reproductions made in Japan." },

  // ── Fast fashion ────────────────────────────────────
  zara: { madeIn: "Spain, Portugal, Morocco, Turkey, Asia", eco: 2, note: "Publishes targets and suppliers, but sells at enormous volume." },
  hm: { madeIn: "Bangladesh, China, Turkey, other", eco: 2, note: "Publishes its supplier list and garment collecting; huge volume." },
  uniqlo: { madeIn: "China, Vietnam, Bangladesh, other", eco: 2, note: "Publishes main factories; durable basics, very high volume." },
  shein: { madeIn: "China", eco: 1, note: "Thousands of new styles a day; repeated labour and transparency concerns." },
  primark: { madeIn: "Bangladesh, China, India, other", eco: 2, note: "Publishes its factory map; very low prices and high volume." },
  mango: { madeIn: "Turkey, Morocco, Asia", eco: 2, note: "Publishes suppliers and targets; high volume." },
  bershka: { madeIn: "Spain, Morocco, Turkey, Asia", eco: 2, note: "Inditex group reporting; very trend-driven." },
  "pull-bear": { madeIn: "Spain, Morocco, Turkey, Asia", eco: 2, note: "Inditex group reporting; very trend-driven." },
  asos: { madeIn: "Turkey, China, India, UK, other", eco: 2, note: "Publishes supplier list; vast online range." },
  boohoo: { madeIn: "UK, China, Pakistan, other", eco: 1, note: "Past supplier wage and conditions scandals; ultra-fast model." },
  "fashion-nova": { madeIn: "USA, China", eco: 1, note: "US Labor Dept wage findings at suppliers; ultra-fast model." },
};
