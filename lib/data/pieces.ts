// Shared between the wardrobe form (client) and the piece actions (server).

export const PIECE_TYPES = [
  "Outerwear", "Tailoring", "Knitwear", "Shirts", "T-shirts", "Trousers",
  "Denim", "Dresses", "Skirts", "Footwear", "Bags", "Accessories",
] as const;

export const FIT_LABELS = {
  RUNS_SMALL: "Runs small",
  TRUE_TO_SIZE: "True to size",
  RUNS_LARGE: "Runs large",
} as const;
