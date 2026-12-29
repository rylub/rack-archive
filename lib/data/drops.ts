// The drops calendar: releases announced by the brand, or reported as fact by the
// fashion or running press. No rumours, leaks or "expected" dates.
//
// To add one, open the page that gives its date first, then add a line below.
// This is static data on purpose: deploys don't run the seed.

import type { DropLabel } from "./types";

export type Drop = {
  id: string;
  brandId: string;
  name: string;
  /** The day it's out ("2027-01-09"), or only the month ("2027-02") when that's all the source says. */
  date: string;
  type: DropLabel;
  /** Set when the date is for one market. */
  region?: "Japan" | "US";
  /** A page we have read that names the release and gives its date. */
  link: string;
  sourceName: string;
  /** The day we read it. */
  checkedAt: string;
};

export const DROPS: Drop[] = [
  { id: "uniqlo-theory-down-2027", brandId: "uniqlo", name: "Down jacket and coat with Theory", date: "2027-01-01", type: "Collab", region: "Japan", link: "https://www.uniqlo.com/jp/ja/contents/corp/press-release/2026/12/_theory_2027_1_1.html", sourceName: "Uniqlo", checkedAt: "2026-12-28" },
  { id: "puma-speedcat-goat-2027", brandId: "puma", name: 'Speedcat "Year of the Goat"', date: "2027-01-01", type: "Seasonal", region: "US", link: "https://us.puma.com/us/en/launch-calendar", sourceName: "Puma", checkedAt: "2026-12-28" },
  { id: "tnf-shaded-dyeing-sierra-2027", brandId: "north-face", name: "Shaded-Dyeing Sierra parka and vest", date: "2027-01-02", type: "Limited", region: "Japan", link: "https://hypebeast.com/2026/12/the-north-face-shaded-dyeing-sierra-parka-vest-yosemite-japan-release", sourceName: "Hypebeast", checkedAt: "2026-12-28" },
  { id: "saucony-retro-tech-ss27", brandId: "saucony", name: "Retro Tech Spring/Summer 2027, first colours", date: "2027-01-02", type: "Seasonal", region: "Japan", link: "https://www.wwdjapan.com/articles/2584429", sourceName: "WWD Japan", checkedAt: "2026-12-28" },
  { id: "arcteryx-beams-boy-night-rose-2027", brandId: "arcteryx", name: "Night Rose collection with BEAMS BOY", date: "2027-01-08", type: "Collab", region: "Japan", link: "https://www.fashionsnap.com/article/2026-12-24/beams-arc-teryx-exclusive/", sourceName: "Fashionsnap", checkedAt: "2026-12-28" },
  { id: "jordan-14-chartreuse-2027", brandId: "jordan", name: 'Air Jordan 14 "Chartreuse"', date: "2027-01-09", type: "Release", region: "US", link: "https://www.nike.com/launch/t/air-jordan-14-chartreuse", sourceName: "Nike", checkedAt: "2026-12-28" },
  { id: "salomon-slab-slr-max-2027", brandId: "salomon", name: "S/LAB SLR Max running shoe", date: "2027-01-13", type: "Release", link: "https://www.gearpatrol.com/footwear/salomon-slab-slr-max-running-shoe/", sourceName: "Gear Patrol", checkedAt: "2026-12-28" },
  { id: "puma-another-cotton-lab-2027", brandId: "puma", name: "Deviate Pure NITRO with Another Cotton Lab", date: "2027-01-29", type: "Collab", region: "US", link: "https://us.puma.com/us/en/launch-calendar", sourceName: "Puma", checkedAt: "2026-12-28" },
  { id: "hoka-mafate-x-2-2027", brandId: "hoka", name: "Mafate X 2 trail shoe", date: "2027-02-25", type: "Release", link: "https://www.gearpatrol.com/footwear/hoka-mafate-x-2/", sourceName: "Gear Patrol", checkedAt: "2026-12-28" },
  { id: "uniqlo-manga-ut-shueisha-2027", brandId: "uniqlo", name: "Manga UT: Shueisha 100th anniversary", date: "2027-02", type: "Collab", region: "Japan", link: "https://animeanime.jp/article/2026/12/18/105747.html", sourceName: "Anime! Anime!", checkedAt: "2026-12-28" },
  { id: "vans-sza-2-2027", brandId: "vans", name: "VANSZA with SZA, second drop", date: "2027-04-08", type: "Collab", link: "https://fashionunited.com/news/retail/vans-and-sza-launch-collaborative-collection-vansza/2026101675215", sourceName: "FashionUnited", checkedAt: "2026-12-28" },
];

/** By date. A drop with only a month goes after that month's dated ones. */
export function byDate(a: { date: string }, b: { date: string }) {
  const key = (d: string) => (d.length === 7 ? `${d}-99` : d);
  return key(a.date).localeCompare(key(b.date));
}

/** Out today or later. A drop with only a month counts until that month ends. */
export function isUpcoming(date: string, today: string) {
  return date >= today.slice(0, date.length);
}
