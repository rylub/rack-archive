import { describe, expect, it } from "vitest";
import { dropKey, dropOf, imageSearchUrl, photoQueue, type QueueRow } from "@/lib/photo-queue";

const row = (brand: string, name: string, more: Partial<QueueRow> = {}): QueueRow => ({
  id: `${brand}-${name}`,
  name,
  category: "Denim",
  href: `/pieces/${name}`,
  position: 0,
  brand: { slug: brand.toLowerCase(), name: brand },
  photo: null,
  owned: false,
  wanted: false,
  brandLiked: false,
  done: false,
  ...more,
});
const order = (rows: QueueRow[]) => photoQueue(rows).pieces.map((p) => p.id);

describe("photoQueue", () => {
  it("puts drops before everything else, and tells them from pieces", () => {
    const drop = row("Zzz", "drop", { id: dropKey("zzz-2027") });
    expect(order([row("Aaa", "owned", { owned: true }), drop])).toEqual(["drop:zzz-2027", "Aaa-owned"]);
    expect([dropOf(drop.id), dropOf("cat-vans-old-skool")]).toEqual(["zzz-2027", null]);
  });

  it("starts with pieces you own, then want, then from brands you like, then the rest by brand", () => {
    const rows = [
      row("Aaa", "rest"),
      row("Bbb", "liked", { brandLiked: true }),
      row("Ccc", "wanted", { wanted: true }),
      row("Ddd", "owned", { owned: true }),
      row("Ééé", "rest"),
      row("Zzz", "owned", { owned: true, brandLiked: true }),
      row("Zzz", "liked", { brandLiked: true }),
      row("Fff", "rest"),
    ];
    const expected = ["Ddd-owned", "Zzz-owned", "Ccc-wanted", "Bbb-liked", "Zzz-liked", "Aaa-rest", "Ééé-rest", "Fff-rest"];
    expect(order(rows)).toEqual(expected);
    expect(order([...rows].reverse())).toEqual(expected);
  });

  it("keeps a brand's pieces together, in catalogue order, with pieces members added last", () => {
    expect(
      order([
        row("Bbb", "one"),
        row("Aaa", "added z", { position: null }),
        row("Aaa", "added b", { position: null }),
        row("Aaa", "second", { position: 1 }),
        row("Aaa", "tenth", { position: 10 }),
        row("Aaa", "first", { position: 0 }),
      ]),
    ).toEqual(["Aaa-first", "Aaa-second", "Aaa-tenth", "Aaa-added b", "Aaa-added z", "Bbb-one"]);
  });

  it("leaves out pieces that have a photo, but counts them", () => {
    const { pieces, brands } = photoQueue([row("Bbb", "x"), row("Aaa", "x", { done: true, owned: true }), row("Aaa", "y"), row("Ccc", "x", { done: true })]);
    expect(pieces.map((p) => p.id)).toEqual(["Aaa-y", "Bbb-x"]);
    expect(brands).toEqual([
      { slug: "aaa", name: "Aaa", total: 2, done: 1 },
      { slug: "bbb", name: "Bbb", total: 1, done: 0 },
      { slug: "ccc", name: "Ccc", total: 1, done: 1 },
    ]);
  });

  it("sends the browser only what it shows", () => {
    expect(photoQueue([row("Aaa", "x", { owned: true, photo: "/pieces/x.webp" })]).pieces).toEqual([
      { id: "Aaa-x", name: "x", category: "Denim", href: "/pieces/x", brand: { slug: "aaa", name: "Aaa" }, photo: "/pieces/x.webp" },
    ]);
    expect(photoQueue([])).toEqual({ pieces: [], brands: [] });
  });
});

it("searches for the brand and the piece", () => {
  const url = new URL(imageSearchUrl({ name: "501 & Original", brand: { name: "Levi's" } }));
  expect(url.searchParams.get("q")).toBe("Levi's 501 & Original");
  expect(url.protocol).toBe("https:");
});
