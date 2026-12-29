import type { RequestOptions } from "node:https";
import { Readable } from "node:stream";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchImage } from "@/lib/fetch-image";

type Answer = { status?: number; type?: string; location?: string; body?: string | Iterable<string> };

// A pretend internet: nothing in this file is really downloaded.
const web = vi.hoisted(() => ({ answers: {} as Record<string, Answer>, opened: [] as { url: string; options: RequestOptions }[] }));
vi.mock("node:https", () => ({
  get(url: URL, options: RequestOptions, done: (res: unknown) => void) {
    web.opened.push({ url: url.href, options });
    const { status = 200, type = "text/html; charset=utf-8", location, body = "" } = web.answers[url.href] ?? { status: 404 };
    const chunks = typeof body === "string" ? [Buffer.from(body)] : Readable.from(body).map((s) => Buffer.from(s));
    const headers = { "content-type": type, ...(location && { location }) };
    done(Object.assign(Readable.from(chunks), { statusCode: status, headers, complete: true }));
    return { on() {} };
  },
}));

const PAGE = "https://shop.example.com/products/jacket";
const IMAGE = "https://cdn.example.com/jacket.jpg";
const image = { type: "image/jpeg", body: "the picture" };
const og = (link: string) => `<html><head><meta property="og:image" content="${link}"></head></html>`;
const opened = () => web.opened.map((o) => o.url);

beforeEach(() => {
  web.answers = {};
  web.opened = [];
});

describe("a link to a product page", () => {
  it("downloads the page's main picture", async () => {
    web.answers = { [PAGE]: { body: og(IMAGE) }, [IMAGE]: image };
    const got = await fetchImage(PAGE);
    expect(got.ok && got.data.toString()).toBe("the picture");
    expect(opened()).toEqual([PAGE, IMAGE]);
  });

  it.each([
    ["relative", "/img/a.jpg", "https://shop.example.com/img/a.jpg"],
    ["relative to the page", "a.jpg", "https://shop.example.com/products/a.jpg"],
    ["protocol-relative", "//cdn.example.com/jacket.jpg", IMAGE],
    ["http, which is opened as https", "http://cdn.example.com/jacket.jpg", IMAGE],
  ])("resolves a link that's %s", async (_, link, full) => {
    web.answers = { [PAGE]: { body: og(link) }, [full]: image };
    expect((await fetchImage(PAGE)).ok).toBe(true);
    expect(opened()).toEqual([PAGE, full]);
  });

  it("resolves it against the address the page moved to", async () => {
    const moved = "https://www.example.org/en/jacket";
    web.answers = { [PAGE]: { status: 301, location: moved }, [moved]: { body: og("a.jpg") }, "https://www.example.org/en/a.jpg": image };
    expect((await fetchImage(PAGE)).ok).toBe(true);
  });

  it.each([
    "https://127.0.0.1/a.jpg", "http://169.254.169.254/latest/meta-data", "https://localhost/a.jpg", "https://[::1]/a.jpg", "https://2130706433/a.jpg",
    "https://intranet/a.jpg", "https://cdn.example.com:8443/a.jpg", "https://me:pw@cdn.example.com/a.jpg", "file:///etc/passwd", "data:image/png;base64,AAAA", "javascript:alert(1)",
  ])("never opens %s, whatever the page says", async (link) => {
    web.answers = { [PAGE]: { body: og(link) } };
    expect(await fetchImage(PAGE)).toEqual({ ok: false, error: expect.stringContaining("Couldn't find a picture on that page") });
    expect(opened()).toEqual([PAGE]);
  });

  it("checks the address the picture's name points at, like a pasted link", async () => {
    web.answers = { [PAGE]: { body: og(IMAGE) }, [IMAGE]: image };
    await fetchImage(PAGE);
    expect(web.opened).toHaveLength(2);
    for (const { options } of web.opened) {
      // This runs when connecting. "localhost" stands in for a public name that points somewhere private.
      const error = await new Promise((done) => options.lookup!("localhost", {}, done));
      expect(error).toBeInstanceOf(Error);
    }
  });

  it("holds the picture's redirects to the same rules", async () => {
    web.answers = { [PAGE]: { body: og(IMAGE) }, [IMAGE]: { status: 302, location: "http://169.254.169.254/latest" } };
    expect((await fetchImage(PAGE)).ok).toBe(false);
    expect(opened()).toEqual([PAGE, IMAGE]);

    web.opened = [];
    const hop = (n: number) => `https://cdn.example.com/${n}`;
    web.answers = { [PAGE]: { body: og(hop(0)) }, ...Object.fromEntries(Array.from({ length: 20 }, (_, n) => [hop(n), { status: 302, location: hop(n + 1) }])) };
    expect((await fetchImage(PAGE)).ok).toBe(false);
    expect(opened()).toHaveLength(6); // the page, the picture's link and four redirects
  });

  it("doesn't go on to a second page", async () => {
    const second = "https://shop.example.com/viewer";
    web.answers = { [PAGE]: { body: og(second) }, [second]: { body: og(IMAGE) }, [IMAGE]: image };
    expect(await fetchImage(PAGE)).toEqual({ ok: false, error: expect.stringContaining("Couldn't find a picture on that page") });
    expect(opened()).toEqual([PAGE, second]);
  });

  it("passes over a picture it can't use for one it can, and opens only that", async () => {
    web.answers = { [PAGE]: { body: og("data:image/gif;base64,AAAA") + `<meta name="twitter:image" content="${IMAGE}">` }, [IMAGE]: image };
    expect((await fetchImage(PAGE)).ok).toBe(true);
    expect(opened()).toEqual([PAGE, IMAGE]);
  });

  it("stops reading a page that never ends, and uses what it has", async () => {
    let sent = 0;
    function* endless() {
      yield og(IMAGE);
      for (;;) yield "<p>more</p>".repeat(((sent += 11_000), 1000));
    }
    web.answers = { [PAGE]: { body: endless() }, [IMAGE]: image };
    expect((await fetchImage(PAGE)).ok).toBe(true);
    expect(sent).toBeGreaterThan(1_900_000);
    expect(sent).toBeLessThan(2_500_000);
  });

  it("says so when there's no picture, or the site refuses", async () => {
    web.answers = { [PAGE]: { body: "<html><title>Nothing here</title></html>" } };
    expect(await fetchImage(PAGE)).toEqual({ ok: false, error: expect.stringContaining("Couldn't find a picture on that page") });
    web.answers = { [PAGE]: { status: 403, body: og(IMAGE) } };
    expect(await fetchImage(PAGE)).toEqual({ ok: false, error: expect.stringContaining("error 403") });
    expect(opened()).toEqual([PAGE, PAGE]);
  });
});

it("still downloads a link straight to a picture, and turns away one that's too big", async () => {
  web.answers = { [IMAGE]: image };
  expect((await fetchImage(IMAGE)).ok).toBe(true);
  function* huge() {
    for (;;) yield "x".repeat(1_000_000);
  }
  web.answers = { [IMAGE]: { type: "image/jpeg", body: huge() } };
  expect(await fetchImage(IMAGE)).toEqual({ ok: false, error: "That image is too large. Try a smaller one." });
});
