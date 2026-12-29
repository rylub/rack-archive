// Brand facts that anyone can check. A fact here replaces the estimate from
// `facts.ts` on the brand page and on /compare. Same keys as `facts.ts`.
//
// Rules for adding one:
//   - Open the link and find the passage yourself. Search results don't count.
//   - Prefer the company's own reports, regulators, courts and Fashion Revolution,
//     then established news organisations. No shopping blogs or licensed ratings.
//   - Say what the source says and no more. If it covers a whole group, say so.
//   - Anything negative names who said it and when, with the outcome if there was one.
//   - Not sure? Leave it out. The page falls back to the labelled estimate.
//
// This is static data on purpose: deploys don't run the seed.

export type Source = {
  url: string;
  publisher: string;
  title: string;
  /** What it covers, or when it came out: "2025", "2026-11" or "2025-08-04". */
  date: string;
  /** The day someone last opened the link and found the passage. */
  checked: string;
};

export type SourcedFact = { claim: string; source: Source };

export type BrandSources = {
  /** `value` is the headline, e.g. "China, Bangladesh, other". */
  madeIn?: SourcedFact & { value: string };
  /** Who calls it fast fashion. */
  fastFashion?: SourcedFact;
  /** One to three facts shown under the 1–5 score, which stays an estimate. */
  sustainability?: SourcedFact[];
};

const CHECKED = "2026-12-28";

/** Shorthand so each entry stays readable. */
const src = (publisher: string, title: string, date: string, url: string, checked = CHECKED): Source => ({
  url,
  publisher,
  title,
  date,
  checked,
});

const WFF_URL = "https://www.fashionrevolution.org/wp-content/uploads/2026/12/What_Fuels_Fashion_2025.pdf";
// Published September 2025; still the latest edition when checked. It scores what brands
// disclose, not how sustainable they are, so the claims have to say that.
const INDEX = src("Fashion Revolution", "What Fuels Fashion? 2025, pages 20 and 21", "2025-09", WFF_URL);
const INDEX_TRACEABILITY = src("Fashion Revolution", "What Fuels Fashion? 2025, page 35", "2025-09", WFF_URL);
const CMA = src(
  "Competition and Markets Authority",
  "Green claims: CMA secures landmark changes from ASOS, Boohoo and Asda",
  "2024-03-27",
  "https://www.gov.uk/government/news/green-claims-cma-secures-landmark-changes-from-asos-boohoo-and-asda",
);

const indexScore = (score: number, extra = "", start = "Scored"): SourcedFact => ({
  claim: `${start} ${score}% in a 2025 index of what 200 big fashion brands publish about climate and energy${extra}. The average was 14%.`,
  source: INDEX,
});
const noTraceability: SourcedFact = {
  claim: "Scored zero in the index's traceability section, which looks at published supplier lists. So did 89 of the other 199 brands.",
  source: INDEX_TRACEABILITY,
};
const cmaUndertakings = (name: string): SourcedFact => ({
  claim: `In March 2024 ${name} agreed with the UK's competition regulator to make only accurate, clear green claims. The agreement was voluntary, with no admission of wrongdoing.`,
  source: CMA,
});

// Zara, Bershka and Pull&Bear share an owner, which reports for the whole group.
const inditexMadeIn: BrandSources["madeIn"] = {
  value: "Spain, Portugal, Morocco, Turkey, Asia",
  claim:
    "Main production markets named by owner Inditex, for all its brands. In Asia: India, Bangladesh, Pakistan, Vietnam, China and Cambodia.",
  source: src(
    "Inditex",
    "Annual Report 2025: non-financial and sustainability information, page 193",
    "2025",
    "https://www.inditex.com/itxcomweb/api/media/f8d28973-3e94-45a5-9b0f-9e4d4b1c14b3/SustainabilityReport.pdf",
  ),
};
const inditexFastFashion: SourcedFact = {
  claim: "Asharq Al-Awsat called owner Inditex a fast fashion giant in December 2025.",
  source: src(
    "Asharq Al-Awsat",
    "Zara Owner Inditex Reports Strong Start to Winter Sales",
    "2025-12-03",
    "https://english.aawsat.com/fashion/5215427-zara-owner-inditex-reports-strong-start-winter-sales",
  ),
};

// Brands where the index is all we have so far. "Made in" stays an estimate for these.
const INDEX_SCORES: Record<string, number> = {
  puma: 51, gucci: 47, asics: 38, adidas: 37, hermes: 36, "new-balance": 29, "north-face": 28, vans: 28,
  "saint-laurent": 27, bottega: 27, balenciaga: 27, nike: 27, jordan: 27, converse: 27, levis: 26, fendi: 21, zegna: 18,
  prada: 15, celine: 15, dior: 15, lv: 15, burberry: 15, versace: 15, valentino: 13, moncler: 13, lee: 13, wrangler: 13,
  "jil-sander": 11, diesel: 11, brunello: 9, mizuno: 9, reebok: 0,
};
const NO_TRACEABILITY = new Set(["celine", "dior", "lv", "burberry", "moncler", "jil-sander", "diesel", "brunello", "reebok"]);

const fromIndex = Object.fromEntries(
  Object.entries(INDEX_SCORES).map(([id, score]): [string, BrandSources] => [
    id,
    { sustainability: [indexScore(score), ...(NO_TRACEABILITY.has(id) ? [noTraceability] : [])] },
  ]),
);

export const FACT_SOURCES: Record<string, BrandSources> = {
  ...fromIndex,
  // The index scores Ralph Lauren as a whole, not the Polo line.
  "polo-ralph": { sustainability: [indexScore(28, "", "Ralph Lauren scored")] },
  zara: {
    madeIn: inditexMadeIn,
    fastFashion: {
      claim: "The Irish Times called Zara a fast-fashion pioneer in July 2026.",
      source: src(
        "The Irish Times",
        "Uniqlo's plan to dominate global fashion",
        "2026-07-01",
        "https://www.irishtimes.com/business/2026/07/01/uniqlos-plan-to-dominate-global-fashion/",
      ),
    },
    sustainability: [indexScore(35), noTraceability],
  },
  bershka: { madeIn: inditexMadeIn, fastFashion: inditexFastFashion, sustainability: [indexScore(35), noTraceability] },
  "pull-bear": { madeIn: inditexMadeIn, fastFashion: inditexFastFashion, sustainability: [indexScore(35), noTraceability] },
  hm: {
    madeIn: {
      value: "China, Bangladesh, other",
      claim: "H&M Group names China and Bangladesh as its largest production markets for clothing, across all its brands.",
      source: src("H&M Group", "Supply chain", "2026", "https://hmgroup.com/sustainability/supply-chain/"),
    },
    fastFashion: {
      claim: "Trellis called H&M Group a fast fashion giant in September 2025.",
      source: src(
        "Trellis",
        "Fashion Revolution slams industry on energy use and disclosure",
        "2025-09-25",
        "https://trellis.net/article/fashion-revolution-report-slams-industry-decarbonization-transparency/",
      ),
    },
    sustainability: [
      indexScore(71, ", the highest of all"),
      {
        claim: "H&M Group says its public supplier list covers the factories behind 99% of the products it sells.",
        source: src("H&M Group", "Supply chain", "2026", "https://hmgroup.com/sustainability/supply-chain/"),
      },
      {
        claim:
          "In September 2022 H&M promised the Dutch consumer regulator it would change or drop unclear sustainability claims and donate €500,000. The regulator imposed no sanctions.",
        source: src(
          "Netherlands Authority for Consumers and Markets",
          "Going forward, Decathlon and H&M will provide better information about sustainability to consumers",
          "2022-09-13",
          "https://www.acm.nl/en/publications/going-forward-decathlon-and-handm-will-provide-better-information-about-sustainability-consumers",
        ),
      },
    ],
  },
  // No fast-fashion source: the coverage we found contrasts Uniqlo with fast fashion.
  uniqlo: {
    madeIn: {
      value: "China, Vietnam, Bangladesh, other",
      claim:
        "By our count, owner Fast Retailing's list has 366 garment factories for all its brands: 194 in China, 68 in Vietnam, 27 in Bangladesh, the rest elsewhere.",
      source: src(
        "Fast Retailing",
        "Production partner list",
        "2026-08-31",
        "https://www.fastretailing.com/eng/sustainability/labor/list.html",
      ),
    },
    sustainability: [
      indexScore(23),
      {
        claim: "Owner Fast Retailing has published a list of its production partners since 2017.",
        source: src(
          "Fast Retailing",
          "Production partner list",
          "2026-08-31",
          "https://www.fastretailing.com/eng/sustainability/labor/list.html",
        ),
      },
    ],
  },
  shein: {
    madeIn: {
      value: "China, Turkey, Brazil, other",
      claim: "Shein says outside suppliers in hubs including China, Turkey and Brazil made its own-brand products in 2025. Most suppliers are in China.",
      source: src(
        "Shein",
        "2025 Sustainability and Social Impact Report, page 4",
        "2025",
        "https://cdn.sanity.io/files/44sbcf22/production/c03664f8e909ab0b86cfa90012999d570dce1457.pdf",
      ),
    },
    fastFashion: {
      claim: "Italy's competition authority described Shein as working in fast and superfast fashion in August 2025.",
      source: src(
        "Italian Competition Authority",
        "1 million euros fine imposed on Shein for misleading and omissive green claims (PS12709)",
        "2025-08-04",
        "https://en.agcm.it/en/media/press-releases/2025/8/PS12709",
      ),
    },
    sustainability: [
      indexScore(13),
      {
        claim:
          "In August 2025 Italy's competition authority fined the company that runs Shein's European sites €1 million over environmental claims it found misleading or deceptive.",
        source: src(
          "Italian Competition Authority",
          "1 million euros fine imposed on Shein for misleading and omissive green claims (PS12709)",
          "2025-08-04",
          "https://en.agcm.it/en/media/press-releases/2025/8/PS12709",
        ),
      },
    ],
  },
  primark: {
    madeIn: {
      value: "China, Bangladesh, India, other",
      claim: "Primark's map shows 740 production sites in 15 countries, including 362 in China, 137 in Bangladesh and 100 in India.",
      source: src("Primark", "Global Sourcing Map", "2026-11", "https://globalsourcingmap.primark.com/"),
    },
    fastFashion: {
      claim: "CoStar News called Primark a global fast-fashion retailer in September 2025.",
      source: src(
        "CoStar News",
        "Fast-fashion retailer Primark builds out US footprint",
        "2025-09-11",
        "https://www.costar.com/article/786328345/fast-fashion-retailer-primark-builds-out-us-footprint",
      ),
    },
    sustainability: [
      indexScore(15),
      {
        claim: "Primark says its public factory map covers about 95% of the products sold in its stores.",
        source: src("Primark", "Global Sourcing Map", "2026-11", "https://globalsourcingmap.primark.com/"),
      },
    ],
  },
  mango: {
    madeIn: {
      value: "China, Bangladesh, Cambodia, Vietnam, other",
      claim: "Mango says China was its main supplier market by volume in 2025, followed by Bangladesh, Cambodia and Vietnam.",
      source: src(
        "Mango",
        "Modern Slavery Statement, financial year 2025",
        "2025",
        "https://media.mango.com/is/content/punto/mfg-dam-modern-slavery-statement-EN",
      ),
    },
    fastFashion: {
      claim: "Malay Mail called Mango a Spanish fast fashion powerhouse in December 2024.",
      source: src(
        "Malay Mail",
        "Founder of Spanish fast fashion powerhouse Mango, Isak Andic, dies in mountain fall near Barcelona, aged 71",
        "2024-12-15",
        "https://www.malaymail.com/news/money/2024/12/15/founder-of-spanish-fast-fashion-powerhouse-mango-isak-andic-dies-in-mountain-fall-near-barcelona-aged-71/159895",
      ),
    },
    sustainability: [
      indexScore(32),
      {
        claim: "Mango says it has published its factory list on its website and on Open Supply Hub.",
        source: src(
          "Mango",
          "Modern Slavery Statement, financial year 2025",
          "2025",
          "https://media.mango.com/is/content/punto/mfg-dam-modern-slavery-statement-EN",
        ),
      },
    ],
  },
  asos: {
    madeIn: {
      value: "China, Bangladesh, Turkey, India, Morocco, other",
      claim: "ASOS names these as its top five sourcing countries for its own brands. Other labels it sells aren't included.",
      source: src(
        "ASOS",
        "Modern Slavery Statement 2025–2026, pages 7 and 8",
        "2026",
        "https://www.asosplc.com/media/im2f3hik/asos-modern-slavery-statement-2026-1.pdf",
      ),
    },
    fastFashion: {
      claim: "Asharq Al-Awsat called ASOS a British fast-fashion retailer in November 2025.",
      source: src(
        "Asharq Al-Awsat",
        "UK Fast-fashion Retailer ASOS Forecasts Annual Profit Miss on Somber Demand",
        "2025-11-21",
        "https://english.aawsat.com/fashion/5211161-uk-fast-fashion-retailer-asos-forecasts-annual-profit-miss-somber-demand",
      ),
    },
    sustainability: [
      indexScore(14),
      {
        claim: "ASOS says it has published a list of its main factories since 2017.",
        source: src(
          "ASOS",
          "Factory list",
          "2026-12",
          "https://www.asosplc.com/media/cmzk3m5n/asos-factory-list-fy27-q1.pdf",
        ),
      },
      cmaUndertakings("ASOS"),
    ],
  },
  // "Made in" stays an estimate: the group's factory list wouldn't open when we checked.
  boohoo: {
    fastFashion: {
      claim: "City AM called Boohoo a fast fashion firm in October 2026.",
      source: src(
        "City AM",
        "Boohoo eyes £100m profit as online seller revives fortunes",
        "2026-10-23",
        "https://www.cityam.com/boohoo-eyes-100m-profit-as-online-seller-revives-fortunes/",
      ),
    },
    sustainability: [
      indexScore(11),
      {
        claim: "Owner Debenhams Group says it publishes its global factory list and updates it at least every four months.",
        source: src(
          "Debenhams Group",
          "Responsible sourcing",
          "2026",
          "https://www.debenhamsgroup.com/sustainability/responsible-sourcing/",
        ),
      },
      cmaUndertakings("Boohoo"),
    ],
  },
  // "Made in" stays an estimate: nothing recent and solid says where its clothes are made.
  "fashion-nova": {
    fastFashion: {
      claim: "The US Federal Trade Commission called Fashion Nova a fast fashion retailer in January 2025.",
      source: src(
        "Federal Trade Commission",
        "FTC Sends Refunds to Consumers Affected by Fashion Nova's Deceptive Review Practices",
        "2025-01-28",
        "https://www.ftc.gov/news-events/news/press-releases/2025/01/ftc-sends-refunds-consumers-affected-fashion-novas-deceptive-review-practices",
      ),
    },
    sustainability: [indexScore(0), noTraceability],
  },
};

/** "2025", "Nov 2026" or "Aug 2025", from a source's `date` or `checked` day. */
export function sourceDate(date: string) {
  if (/^\d{4}$/.test(date)) return date;
  return new Date(date).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
}
