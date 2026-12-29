// View models passed from server queries to components. Plain, serialisable data.

export type PriceLabel = "Budget" | "Mid" | "Premium" | "Luxury";
export type DropLabel = "Seasonal" | "Collab" | "Limited" | "Restock" | "Sale" | "Release";

export type BrandView = {
  id: string;
  slug: string;
  name: string;
  category: string | null;
  origin: string | null;
  priceRange: PriceLabel | null;
  description: string | null;
  tags: string[];
  /** Blended community rating (seed baseline + member ratings); null when unrated. */
  rating: number | null;
  ratingCount: number;
  /** Members who like it (plus the seed baseline). */
  followers: number;
  fastFashion: boolean;
  /** Estimated: where the clothes are mostly made. `fact-sources.ts` overrides it where we have a source. */
  madeIn: string | null;
  /** Estimated sustainability, 1–5. Always shown as an estimate. */
  ecoScore: number | null;
  ecoNote: string | null;
};

/** A piece in a brand's catalogue, with how many members own or want it. */
export type CataloguePiece = {
  id: string;
  name: string;
  category: string | null;
  owners: number;
  wanters: number;
  /** True for the seeded signature pieces; false when a member added it. */
  signature: boolean;
  /** The newest approved photo from an owner, or an openly licensed one. */
  photo: string | null;
};

/** The viewer's own photo of a piece. `waiting` means only they can see it so far. */
export type OwnPhoto = { url: string; waiting: boolean };

export type DropView = {
  id: string;
  brandSlug: string;
  brandName: string;
  name: string;
  /** ISO day, e.g. "2027-01-09", or only the month ("2027-02") when that's all we know. */
  date: string;
  type: DropLabel;
  /** Set when the date is for one market. */
  region?: string;
  /** Where the date comes from. */
  link: string;
  sourceName: string;
  /** The day we read the source. */
  checkedAt: string;
};

export type ViewerBrandState = {
  signedIn: boolean;
  /** The member's 0–10 score for this brand, from ranking it against others in its kind. */
  rating: number | null;
  /** Where it sits in their list for this kind, e.g. 3 of 8. */
  rank: { place: number; of: number; category: string | null } | null;
  review: string | null;
  following: boolean;
};

export type ReviewView = {
  id: string;
  author: string;
  /** Links the review to the member's page; null when their archive is private. */
  authorUsername: string | null;
  rating: number;
  review: string;
  /** ISO day of the latest edit. */
  date: string;
};

export type FitLabel = "RUNS_SMALL" | "TRUE_TO_SIZE" | "RUNS_LARGE";

export type PieceView = {
  id: string;
  name: string;
  category: string | null;
  status: "OWNED" | "WISHLIST" | "SOLD";
  brandSlug: string;
  brandName: string;
  rating: number | null;
  quality: number | null;
  fit: FitLabel | null;
  wouldBuyAgain: boolean | null;
  review: string | null;
  /** Viewer-only fields: what they paid, how often they've worn it. Absent on public pages. */
  price?: number | null;
  size?: string | null;
  wears?: number;
  lastWorn?: string | null;
  woreToday?: boolean;
  photo?: OwnPhoto | null;
  /** An admin's private photo of the piece, shown when they have none of their own. */
  privatePhoto?: string | null;
};

/** Aggregated from members' piece verdicts for one brand. */
export type FitReport = {
  reports: number;
  fit: { small: number; tts: number; large: number };
  /** Most common answer, when there are enough reports to say. */
  verdict: FitLabel | null;
  quality: number | null;
  buyAgain: number | null; // 0–1 share
};

/** A member's public page. Never includes email or wishlist. */
export type MemberProfile = {
  username: string;
  isPrivate: boolean;
  name: string;
  bio: string | null;
  /** ISO day the member joined. */
  since: string;
  followers: number;
  following: number;
  kept: BrandView[];
  verdicts: { brand: BrandView; rating: number; review: string | null; date: string }[];
  pieces: (Omit<PieceView, "status"> & { status: "OWNED" })[];
  lists: ListSummary[];
  /** Recent wears, newest first: the member's diary. */
  diary: DiaryEntry[];
};

export type DiaryEntry = { day: string; piece: { id: string; name: string }; brand: { slug: string; name: string } };

/** A list as it appears in indexes: title, owner and the first few houses. */
export type ListSummary = {
  id: string;
  title: string;
  note: string | null;
  owner: MemberRef;
  count: number;
  /** First four houses, in list order. */
  brands: BrandView[];
  updated: string;
};

export type ListView = ListSummary & { ownerPrivate: boolean; items: BrandView[] };

export type MemberRef = { username: string; name: string };

export type FollowState = { signedIn: boolean; self: boolean; following: boolean };

/** One line in the activity feed. Built from ratings, kept houses and owned pieces. */
export type FeedItem =
  | { kind: "verdict"; id: string; at: string; member: MemberRef; brand: { slug: string; name: string }; rating: number; review: string | null }
  | { kind: "kept"; id: string; at: string; member: MemberRef; brand: { slug: string; name: string } }
  | { kind: "piece"; id: string; at: string; member: MemberRef; brand: { slug: string; name: string }; piece: string; rating: number | null }
  | { kind: "list"; id: string; at: string; member: MemberRef; list: { id: string; title: string; count: number; brands: { slug: string; name: string }[] } }
  | { kind: "wore"; id: string; at: string; member: MemberRef; brand: { slug: string; name: string }; piece: { id: string; name: string } };

export type NoticeItem =
  | { kind: "follow"; id: string; at: string; member: { name: string; username: string | null } }
  | {
      kind: "review";
      id: string;
      at: string;
      member: { name: string; username: string | null };
      brand: { slug: string; name: string };
      rating: number;
      review: string;
    };

export type Notices = {
  items: (NoticeItem & { unread: boolean })[];
  upcoming: DropView[];
};
