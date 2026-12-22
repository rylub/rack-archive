// Outbound "where to buy" links. One place to add affiliate tracking later
// (wrap `url` with the network's redirect); ratings never depend on these.

export type ShopLink = { label: string; url: string; used: boolean };

const q = (s: string) => encodeURIComponent(s.replace(/\s+/g, " ").trim());

/** New and second-hand searches for a brand, or one piece from it. */
export function shopLinks(brand: string, piece?: string): ShopLink[] {
  const term = piece ? `${brand} ${piece}` : brand;
  return [
    { label: "Find it new", url: `https://www.google.com/search?tbm=shop&q=${q(term)}`, used: false },
    { label: "Grailed", url: `https://www.grailed.com/shop?query=${q(term)}`, used: true },
    { label: "eBay", url: `https://www.ebay.com/sch/i.html?_nkw=${q(term)}`, used: true },
    { label: "Vinted", url: `https://www.vinted.com/catalog?search_text=${q(term)}`, used: true },
  ];
}
