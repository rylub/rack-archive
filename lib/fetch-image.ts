import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { get } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { decodePage, pageImages } from "@/lib/html-images";

// Downloads an image from a pasted link. The server does the fetching, so a link must never be able
// to reach anything that isn't on the public internet (this machine, the host's internal network).

const MAX_BYTES = 15_000_000;
/** How much of a web page is read. The tags that name its picture are near the top. */
const MAX_PAGE_BYTES = 2_000_000;
const MAX_REDIRECTS = 4;
const TIMEOUT_MS = 15_000;

const blocked = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(net, bits, "ipv4");

/** Whether an address is on the public internet. For IPv6, only ordinary global addresses count. */
export function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  // 2000::/3 is all of public IPv6; 2002: and 2001:0: can wrap a private IPv4 address.
  return family === 6 && /^[23][0-9a-f]{3}:/i.test(address) && !/^(2002:|2001:(0{0,4}):)/i.test(address);
}

/** The link as a URL we're willing to open, or null. */
export function imageLink(link: string, base?: URL) {
  let url: URL;
  try {
    url = new URL(link.trim(), base);
  } catch {
    return null;
  }
  const host = url.hostname;
  if (url.protocol !== "https:" || url.port || url.username || url.password) return null;
  // Number-only addresses skip the name lookup below, and no shop uses them.
  if (host.startsWith("[") || isIP(host) || !host.includes(".")) return null;
  return url;
}

/** Checks the address actually connected to, so a name can't pass a check and then point elsewhere. */
const publicLookup: LookupFunction = (host, options, done) => {
  dnsLookup(host, { ...options, all: true }, (err, found) => {
    const all = (found ?? []) as LookupAddress[];
    if (err || all.length === 0 || !all.every((a) => isPublicAddress(a.address))) {
      return done(err ?? new Error("Not a public address"), "", 4);
    }
    if (options.all) done(null, all);
    else done(null, all[0].address, all[0].family);
  });
};

export type Fetched = { ok: true; data: Buffer } | { ok: false; error: string };
/** What a link led to. `page` is its content type when that's a web page instead of an image. */
type Loaded = { ok: true; data: Buffer; page: string | null };
type Failed = { ok: false; error: string };

const fail = (error: string): Failed => ({ ok: false, error });
const UNREACHABLE = fail("Couldn't open that link. Check it and try again.");
const COPY_IT = "Right-click the picture, choose “Copy image”, and paste that.";
const NO_PICTURE = fail(`Couldn't find a picture on that page. ${COPY_IT}`);

function open(url: URL, signal: AbortSignal): Promise<Loaded | Failed | { redirect: string }> {
  return new Promise((resolve) => {
    const req = get(
      url,
      {
        lookup: publicLookup,
        signal,
        // Ask for formats we can store; many shops send AVIF otherwise. Web pages come under "anything else".
        headers: { "User-Agent": "Mozilla/5.0 (compatible; image-fetch)", Accept: "image/webp,image/jpeg,image/png,*/*;q=0.1", "Accept-Encoding": "identity" },
      },
      (res) => {
        const stop = (step: Loaded | Failed | { redirect: string }) => {
          resolve(step);
          res.destroy();
        };
        res.on("error", () => resolve(UNREACHABLE));
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) return stop({ redirect: res.headers.location });
        if (status !== 200) return stop(fail(`That site wouldn't send the picture (error ${status}). ${COPY_IT}`));
        const type = res.headers["content-type"] ?? "";
        const page = /^\s*(text\/html|application\/xhtml\+xml)\b/i.test(type) ? type : null;
        const chunks: Buffer[] = [];
        let size = 0;
        const loaded = (): Loaded => ({ ok: true, data: Buffer.concat(chunks), page });
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (!page && size > MAX_BYTES) return stop(fail("That image is too large. Try a smaller one."));
          chunks.push(chunk);
          if (page && size >= MAX_PAGE_BYTES) stop(loaded()); // the start of a long page is enough
        });
        res.on("end", () => resolve(res.complete ? loaded() : UNREACHABLE));
      },
    );
    req.on("error", () => resolve(UNREACHABLE));
  });
}

/** Opens a link, following redirects. `url` is where it ended up. */
async function load(start: URL, signal: AbortSignal): Promise<(Loaded & { url: URL }) | Failed> {
  let url: URL | null = start;
  for (let i = 0; i <= MAX_REDIRECTS && url; i++) {
    const step = await open(url, signal);
    if (!("redirect" in step)) return step.ok ? { ...step, url } : step;
    url = imageLink(step.redirect, url);
  }
  return UNREACHABLE;
}

/** Download the image a link points to. If it's a web page, such as a product page, that's the page's main picture. */
export async function fetchImage(link: string): Promise<Fetched> {
  const url = imageLink(link);
  if (!url) return fail("Paste a full link that starts with https://");
  const signal = AbortSignal.timeout(TIMEOUT_MS); // for all of it, page and picture
  const first = await load(url, signal);
  if (!first.ok || !first.page) return first;

  const picture = pageImages(decodePage(first.data, first.page))
    // Many shops still write http:// here. Only the https version is ever opened.
    .map((found) => imageLink(found.replace(/^http:/i, "https:"), first.url))
    .find((found) => found !== null);
  if (!picture) return NO_PICTURE;
  const image = await load(picture, signal);
  // One page is as far as this goes: if the "picture" is another web page, it isn't searched too.
  return image.ok && image.page ? NO_PICTURE : image;
}
