// Finds picture links in HTML from elsewhere: a product page we downloaded, or what a browser puts on the clipboard.
// That HTML could be anything, so it's only ever read as text. Nothing in it runs or loads, and it's gone through
// once from start to finish, so a huge or broken page can't hold things up.

type Tag = { name: string; attrs: Map<string, string>; text: string };

const NAME = /<([a-z][^\s/>]*)/iy;
const ATTRIBUTE = /[\s/]*([^\s/>=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*)))?/y;
// What's inside these is text, so a tag written in there isn't a real one.
const TEXT_ONLY = new Map(
  ["script", "style", "title", "textarea", "iframe", "noembed", "noframes", "xmp"].map((name) => [name, new RegExp(`</${name}(?=[\\s/>])`, "gi")]),
);

/** The opening tags in some HTML, in order, plus the text inside the ones that hold only text. */
function* tags(html: string): Generator<Tag> {
  let at = 0;
  while ((at = html.indexOf("<", at)) !== -1) {
    if (html.startsWith("<!--", at)) {
      const end = html.indexOf("-->", at + 2);
      if (end === -1) return;
      at = end + 3;
      continue;
    }
    NAME.lastIndex = at;
    const name = NAME.exec(html)?.[1].toLowerCase();
    if (!name) {
      at++;
      continue;
    }
    at = NAME.lastIndex;

    const attrs = new Map<string, string>();
    for (;;) {
      ATTRIBUTE.lastIndex = at;
      const found = ATTRIBUTE.exec(html);
      if (!found) break;
      at = ATTRIBUTE.lastIndex;
      const key = found[1].toLowerCase();
      // When one is repeated the first counts, as in browsers.
      if (!attrs.has(key)) attrs.set(key, found[2] ?? found[3] ?? found[4] ?? "");
    }
    at = html.indexOf(">", at);
    if (at === -1) return; // cut off part way through a tag
    at++;

    let text = "";
    const closing = TEXT_ONLY.get(name);
    if (closing) {
      closing.lastIndex = at;
      const end = closing.exec(html)?.index ?? html.length;
      text = html.slice(at, end);
      at = end;
    }
    yield { name, attrs, text };
  }
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** An attribute as the page meant it: links are full of "&amp;". */
function attribute(tag: Tag, name: string) {
  const text = (tag.attrs.get(name) ?? "").replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|(amp|lt|gt|quot|apos));/gi, (all, dec, hex, word) => {
    if (word) return ENTITIES[word.toLowerCase()];
    const code = dec ? Number(dec) : parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });
  return text.trim();
}

/** The first picture of the first product described in a block of JSON-LD. */
function productImage(json: string): string | null {
  let root: unknown;
  try {
    // Line breaks inside the text are a common mistake here, and JSON doesn't allow them.
    root = JSON.parse(json.replace(/[\u0000-\u001f]+/g, " "));
  } catch {
    return null;
  }
  // Outermost first, so the page's own product comes before any related ones. A list, not recursion: it can be nested very deep.
  const queue: unknown[] = [root];
  for (const node of queue) {
    if (typeof node !== "object" || node === null) continue;
    const { "@type": type, image } = node as Record<string, unknown>;
    if ([type].flat().some((t) => typeof t === "string" && /(^|[/#:])Product(Group)?$/.test(t))) {
      for (const item of [image].flat()) {
        const link = typeof item === "object" && item !== null ? ((item as Record<string, unknown>).url ?? (item as Record<string, unknown>).contentUrl) : item;
        if (typeof link === "string" && link.trim()) return link.trim();
      }
    }
    for (const child of Object.values(node)) if (typeof child === "object" && child !== null) queue.push(child);
  }
  return null;
}

const META = ["og:image:secure_url", "og:image", "og:image:url", "twitter:image", "twitter:image:src"];

/**
 * Links to a page's main picture, best first, just as the page wrote them: the one it gives for link previews
 * (Open Graph, then Twitter), then its product data. They still need checking before anything opens them.
 */
export function pageImages(html: string): string[] {
  const meta = new Map<string, string>();
  let product: string | null = null;
  for (const tag of tags(html)) {
    if (tag.name === "meta") {
      const key = (attribute(tag, "property") || attribute(tag, "name")).toLowerCase();
      const content = attribute(tag, "content");
      if (content && META.includes(key) && !meta.has(key)) meta.set(key, content);
    } else if (tag.name === "script" && /^application\/ld\+json\b/i.test(attribute(tag, "type"))) {
      product ??= productImage(tag.text);
    }
  }
  return [...META.map((key) => meta.get(key)), product].filter((link): link is string => !!link);
}

/** The link of the picture in HTML that a browser copied, or null. */
export function copiedImageLink(html: string): string | null {
  for (const tag of tags(html)) if (tag.name === "img") return attribute(tag, "src") || null;
  return null;
}

/** A page's bytes as text, in the encoding it says it uses. UTF-8 if it doesn't say, or names one that doesn't exist. */
export function decodePage(bytes: Uint8Array, contentType = ""): string {
  const charset = (text: string) => /charset\s*=\s*["']?([\w:.-]+)/i.exec(text)?.[1];
  const start = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  const label =
    (bytes[0] === 0xff && bytes[1] === 0xfe && "utf-16le") ||
    (bytes[0] === 0xfe && bytes[1] === 0xff && "utf-16be") ||
    charset(contentType) ||
    // A tag we could read just now can't be in UTF-16, whatever it claims.
    charset(start)?.replace(/^utf-?16.*/i, "utf-8") ||
    "utf-8";
  try {
    return new TextDecoder(label).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}
