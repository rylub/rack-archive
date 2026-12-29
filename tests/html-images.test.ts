import { describe, expect, it } from "vitest";
import { copiedImageLink, decodePage, pageImages } from "@/lib/html-images";

const A = "https://cdn.shop.com/a.jpg";
const B = "https://cdn.shop.com/b.jpg";
const og = (link: string) => `<meta property="og:image" content="${link}">`;
const twitter = (link: string) => `<meta name="twitter:image" content="${link}">`;
const product = (image: unknown, type: unknown = "Product") =>
  `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": type, name: "Jacket", image })}</script>`;

describe("pageImages", () => {
  it.each([
    ["the usual order", `<meta property="og:image" content="${A}">`],
    ["content first", `<meta content="${A}" property="og:image">`],
    ["single quotes", `<meta property='og:image' content='${A}'/>`],
    ["no quotes", `<meta property=og:image content=${A}>`],
    ["spaces, capitals and line breaks", `<META\n  Property = "OG:Image"\n  CONTENT = " ${A} "\n>`],
    ["name instead of property", `<meta name="og:image" content="${A}">`],
    ["both on one tag", `<meta name="twitter:image" property="og:image" content="${A}">`],
    ["other attributes with > and quotes in them", `<meta data-x="a > b 'c'" property="og:image" content="${A}">`],
    ["a repeated attribute", `<meta property="og:image" content="${A}" content="${B}">`],
  ])("reads og:image with %s", (_, html) => expect(pageImages(`<html><head>${html}</head>`)).toEqual([A]));

  it("reads entities in links", () => {
    expect(pageImages(og("https://cdn.shop.com/a.jpg?w=800&amp;h=900&#38;q=1&#x26;v=2"))).toEqual(["https://cdn.shop.com/a.jpg?w=800&h=900&q=1&v=2"]);
    // Plain ampersands and nonsense stay as they are.
    expect(pageImages(og("https://cdn.shop.com/a.jpg?w=8&h=9&copy=1&#99999999;&#x110000;"))).toEqual(["https://cdn.shop.com/a.jpg?w=8&h=9&copy=1&#99999999;&#x110000;"]);
  });

  it("leaves relative and protocol-relative links for the caller to resolve", () => {
    expect(pageImages(og("/img/a.jpg"))).toEqual(["/img/a.jpg"]);
    expect(pageImages(og("//cdn.shop.com/a.jpg"))).toEqual(["//cdn.shop.com/a.jpg"]);
  });

  it("prefers og:image, then twitter:image, then the product data, wherever they are on the page", () => {
    const C = "https://cdn.shop.com/c.jpg";
    expect(pageImages(product(C) + twitter(B) + og(A))).toEqual([A, B, C]);
    expect(pageImages(product(C) + twitter(B))).toEqual([B, C]);
    expect(pageImages(product(C))).toEqual([C]);
  });

  it("takes the first of several, and the secure version of it", () => {
    expect(pageImages(og(A) + og(B))).toEqual([A]);
    expect(pageImages(og("http://cdn.shop.com/a.jpg") + `<meta property="og:image:secure_url" content="${A}">`)[0]).toBe(A);
    expect(pageImages(og("") + og(B))).toEqual([B]);
  });

  it("isn't fooled by tags that aren't really there", () => {
    const fakes = [
      `<!-- ${og(B)} -->`,
      `<script>document.write('${og(B)}')</script>`,
      `<style>/* ${og(B)} */</style>`,
      `<title>${og(B)}</title>`,
      `<textarea>${og(B)}</textarea>`,
      `<div data-html='${og(B)}'>`,
      `<meta property="og:image:alt" content="${B}">`,
    ];
    for (const fake of fakes) expect(pageImages(fake), fake).toEqual([]);
    expect(pageImages(fakes.join("") + og(A))).toEqual([A]);
    expect(pageImages(`<!--[if !IE]><!-->${og(A)}<!--<![endif]-->`)).toEqual([A]);
    expect(pageImages(`<!-->${og(A)}<!-- x -->`)).toEqual([A]);
  });

  describe("product data", () => {
    it.each([
      ["a link", A],
      ["a list", [A, B]],
      ["an image object", { "@type": "ImageObject", url: A }],
      ["a list of image objects", [{ "@type": "ImageObject", contentUrl: A }, B]],
    ])("reads %s", (_, image) => expect(pageImages(product(image))).toEqual([A]));

    it.each([["Product"], [["Thing", "Product"]], ["http://schema.org/Product"], ["schema:Product"], ["ProductGroup"]])("knows %j is a product", (type) =>
      expect(pageImages(product(A, type))).toEqual([A]));

    it("finds it inside a graph, and the page's own product before related ones", () => {
      const block = { "@graph": [{ "@type": "WebPage", image: B, about: { "@type": "Product", image: B } }, { "@type": "Product", image: A }] };
      expect(pageImages(`<script type="application/ld+json">${JSON.stringify(block)}</script>`)).toEqual([A]);
    });

    it("ignores pictures of other things, broken blocks and other scripts", () => {
      expect(pageImages(product(A, "Organization") + product(A, "ProductReview"))).toEqual([]);
      expect(pageImages(product(null) + product({}) + product([]) + product(5))).toEqual([]);
      expect(pageImages(`<script type="application/ld+json">{"@type":"Product","image":</script>${product(A)}`)).toEqual([A]);
      expect(pageImages(`<script>${JSON.stringify({ "@type": "Product", image: A })}</script>`)).toEqual([]);
    });

    it("forgives line breaks inside the text", () => {
      expect(pageImages(`<script type='application/ld+json'>\n{ "@type": "Product",\n "description": "Two\nlines",\n "image": "https:\\/\\/cdn.shop.com\\/a.jpg" }\n</script>`)).toEqual([A]);
    });
  });

  it.each([
    ["nothing", ""],
    ["plain text", "just some words < and > and &"],
    ["a page without one", "<!doctype html><html><head><title>Hi</title></head><body><img src=a.jpg></body></html>"],
    ["a tag cut off half way", `<meta property="og:image" content="https://cdn.shop.com/a`],
    ["an unfinished comment", `<!-- ${og(A)}`],
    ["an unfinished script", `<script>${og(A)}`],
    ["binary", String.fromCharCode(...Array.from({ length: 5000 }, (_, i) => (i * 7919) % 256))],
  ])("finds nothing in %s", (_, html) => expect(pageImages(html)).toEqual([]));

  it("gets through huge hostile pages quickly", () => {
    const n = 400_000;
    const nested = "[".repeat(n) + "]".repeat(n);
    const pages = {
      "open tags": "<a ".repeat(n),
      "empty tags": "<a>".repeat(n),
      quotes: `<a b="`.repeat(n),
      spaces: `<a${" ".repeat(n)}=`,
      "spaced-out attributes": `<a b${" ".repeat(50)}`.repeat(n / 20),
      comments: "<!--".repeat(n),
      "open scripts": "<script>".repeat(n / 4),
      "closed scripts": "<script></script>".repeat(n / 8),
      "nested data": `<script type="application/ld+json">${nested}</script>`,
      "wide data": `<script type="application/ld+json">[${"{},".repeat(n)}{}]</script>`,
      "a long list of pictures": product(Array.from({ length: n / 4 }, () => "")),
      entities: og("&amp;".repeat(n / 4)),
    };
    for (const [name, page] of Object.entries(pages)) {
      const start = performance.now();
      const found = pageImages(page + og(A));
      expect(performance.now() - start, name).toBeLessThan(2000);
      expect(found.length, name).toBeLessThan(2);
    }
  });
});

describe("copiedImageLink", () => {
  it("reads the link a browser copies along with a picture", () => {
    const chrome = `<html>\r\n<body>\r\n<!--StartFragment--><img src="https://cdn.shop.com/a.jpg?w=1&amp;h=2" alt="A &quot;jacket&quot;"/><!--EndFragment-->\r\n</body>\r\n</html>`;
    expect(copiedImageLink(chrome)).toBe("https://cdn.shop.com/a.jpg?w=1&h=2");
    expect(copiedImageLink(`<meta http-equiv="content-type" content="text/html; charset=utf-8"><img class='x' src='${A}'>`)).toBe(A);
  });
  it("is null when there isn't one", () => {
    for (const html of ["", "<p>words</p>", "<img alt='no link'>", "<img src=''>", `<!-- <img src="${A}"> -->`]) expect(copiedImageLink(html), html).toBeNull();
  });
});

describe("decodePage", () => {
  const latin = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const page = (link: string) => og(link);

  it("uses UTF-8 unless told otherwise", () => {
    expect(decodePage(new TextEncoder().encode("café"))).toBe("café");
    expect(decodePage(new TextEncoder().encode("\ufeffcafé"), "text/html; charset=utf-8")).toBe("café");
  });
  it("believes the header, then the page itself", () => {
    expect(decodePage(latin("caf\xe9"), "text/html; charset=ISO-8859-1")).toBe("café");
    expect(decodePage(latin(`<meta charset="windows-1252">caf\xe9`))).toContain("café");
    expect(decodePage(latin(`<meta http-equiv="Content-Type" content="text/html; charset=windows-1252">caf\xe9`))).toContain("café");
    // Shift_JIS for "服".
    expect(decodePage(Uint8Array.of(0x95, 0x9e), "text/html;charset='Shift_JIS'")).toBe("服");
  });
  it("reads UTF-16 by its byte order mark, and not because a tag says so", () => {
    const utf16 = (s: string) => new Uint8Array([0xff, 0xfe, ...[...s].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8])]);
    expect(pageImages(decodePage(utf16(page(A)), "text/html; charset=utf-8"))).toEqual([A]);
    expect(pageImages(decodePage(latin(`<meta charset="utf-16">${page(A)}`)))).toEqual([A]);
  });
  it("copes with an encoding that doesn't exist", () => {
    expect(pageImages(decodePage(latin(page(A)), "text/html; charset=klingon"))).toEqual([A]);
    expect(decodePage(new Uint8Array())).toBe("");
  });
});
