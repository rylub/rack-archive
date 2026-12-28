import { describe, expect, it } from "vitest";
import { fetchImage, imageLink, isPublicAddress } from "@/lib/fetch-image";

describe("imageLink", () => {
  it("accepts ordinary https links", () => {
    expect(imageLink(" https://cdn.shop.com/a.jpg?w=800 ")?.hostname).toBe("cdn.shop.com");
  });
  it.each([
    "http://cdn.shop.com/a.jpg", "file:///etc/passwd", "https://localhost/a.jpg", "https://127.0.0.1/a.jpg", "https://2130706433/a.jpg",
    "https://0x7f.1/a.jpg", "https://[::1]/a.jpg", "https://cdn.shop.com:8443/a.jpg", "https://me:pw@cdn.shop.com/a.jpg", "a.jpg", "",
  ])("refuses %j", (link) => expect(imageLink(link)).toBeNull());
  it("holds redirects to the same rules", () => {
    const base = new URL("https://cdn.shop.com/a/b.jpg");
    expect(imageLink("/c.jpg", base)?.href).toBe("https://cdn.shop.com/c.jpg");
    expect(imageLink("http://169.254.169.254/latest", base)).toBeNull();
  });
});

describe("isPublicAddress", () => {
  it.each(["8.8.8.8", "151.101.1.1", "172.32.0.1", "2606:4700::1111"])("allows %s", (a) => expect(isPublicAddress(a)).toBe(true));
  it.each([
    "127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255",
    "::1", "::", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "64:ff9b::7f00:1", "2002:7f00:1::", "2001::1", "2001:0:1::1", "nonsense",
  ])("blocks %s", (a) => expect(isPublicAddress(a)).toBe(false));
});

it("won't connect to a name that points at a private address", async () => {
  // Resolves to 127.0.0.1 (or not at all when offline); refused either way.
  expect((await fetchImage("https://localtest.me/a.jpg")).ok).toBe(false);
});
