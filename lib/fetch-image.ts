import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { get } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

// Downloads an image from a pasted link. The server does the fetching, so a link must never be able
// to reach anything that isn't on the public internet (this machine, the host's internal network).

const MAX_BYTES = 15_000_000;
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
type Step = Fetched | { redirect: string };

const fail = (error: string) => ({ ok: false, error }) as const;
const UNREACHABLE = fail("Couldn't open that link. Check it and try again.");

function open(url: URL, signal: AbortSignal): Promise<Step> {
  return new Promise((resolve) => {
    const req = get(
      url,
      {
        lookup: publicLookup,
        signal,
        // Ask for formats we can store; many shops send AVIF otherwise.
        headers: { "User-Agent": "Mozilla/5.0 (compatible; image-fetch)", Accept: "image/webp,image/jpeg,image/png" },
      },
      (res) => {
        const stop = (step: Step) => {
          resolve(step);
          res.destroy();
        };
        res.on("error", () => resolve(UNREACHABLE));
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) return stop({ redirect: res.headers.location });
        if (status !== 200) return stop(fail(`That site wouldn't send the image (error ${status}). Try another site's photo.`));
        if (/^text\/html/i.test(res.headers["content-type"] ?? "")) {
          return stop(fail("That link is a web page. Right-click the picture, choose “Copy image address”, and paste that."));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES) stop(fail("That image is too large. Try a smaller one."));
          else chunks.push(chunk);
        });
        res.on("end", () => resolve(res.complete ? { ok: true, data: Buffer.concat(chunks) } : UNREACHABLE));
      },
    );
    req.on("error", () => resolve(UNREACHABLE));
  });
}

/** Download the image a link points to. */
export async function fetchImage(link: string): Promise<Fetched> {
  let url = imageLink(link);
  if (!url) return fail("Paste a full image link that starts with https://");
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const step = await open(url, signal);
    if (!("redirect" in step)) return step;
    url = imageLink(step.redirect, url);
    if (!url) return UNREACHABLE;
  }
  return UNREACHABLE;
}
