import { describe, expect, it } from "vitest";
import { readLink, readPaste } from "@/lib/pasted-photo";
import { NO_SOURCE, sourceLink } from "@/lib/photo-url";

const LINK = "https://cdn.shop.com/a.jpg?w=1";
const png = new File([Uint8Array.of(1, 2, 3)], "image.png", { type: "image/png" });
const clipboard = (data: Record<string, string>, files: File[] = []) =>
  ({ files: files as unknown as FileList, getData: (type: string) => data[type] ?? "" }) satisfies Pick<DataTransfer, "files" | "getData">;

describe("readPaste", () => {
  it("reads a copied picture, with the link the browser copied beside it", () => {
    expect(readPaste(clipboard({ "text/html": `<!--StartFragment--><img src="${LINK}&amp;h=2"><!--EndFragment-->` }, [png]))).toEqual({ picture: png, source: `${LINK}&h=2` });
  });

  it.each([
    ["nothing beside it (a screenshot)", ""],
    ["a file on this computer", `<img src="file:///C:/Users/someone/AppData/Local/Temp/clip_image001.png">`],
    ["its own data", `<img src="data:image/jpeg;base64,AAAA">`],
    ["a temporary address", `<img src="blob:https://shop.com/1234">`],
    ["a relative link", `<img src="/a.jpg">`],
    ["no picture in the HTML", `<b>words</b>`],
  ])("says it doesn't know the source when there's %s", (_, html) => expect(readPaste(clipboard({ "text/html": html }, [png]))).toEqual({ picture: png, source: NO_SOURCE }));

  it("reads a link", () => {
    expect(readPaste(clipboard({ "text/plain": ` ${LINK}\n` }))).toEqual({ link: LINK });
    // Some browsers copy the address bar as a titled link too.
    expect(readPaste(clipboard({ "text/plain": LINK, "text/html": `<a href="${LINK}">Jacket</a>` }))).toEqual({ link: LINK });
  });

  it.each([["words"], [""], ["http://cdn.shop.com/a.jpg"], [`${LINK} ${LINK}`], [`${LINK}\n${LINK}`], ["file:///C:/a.jpg"], ["javascript:alert(1)"]])("doesn't take %j for one", (text) =>
    expect(readPaste(clipboard({ "text/plain": text }))).toBeNull());

  it("ignores files that aren't pictures, and an empty clipboard", () => {
    expect(readPaste(clipboard({}, [new File(["x"], "notes.pdf", { type: "application/pdf" })]))).toBeNull();
    expect(readPaste(null)).toBeNull();
  });
});

it("turns a preview's own data into a picture with no source", async () => {
  const paste = readLink("data:image/jpeg;base64,/9j/4AAQ");
  if (!paste || !("picture" in paste)) throw new Error("expected a picture");
  expect([paste.picture.type, paste.source]).toEqual(["image/jpeg", NO_SOURCE]);
  expect([...new Uint8Array(await paste.picture.arrayBuffer())]).toEqual([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
  for (const bad of ["data:image/jpeg;base64,", "data:image/jpeg;base64,A", "data:text/html;base64,AAAA", "data:image/svg+xml,<svg>"]) expect(readLink(bad), bad).toBeNull();
});

describe("sourceLink", () => {
  it("records real web addresses as they are", () => {
    for (const link of [LINK, "http://old.shop.com/a.jpg", "https://shop.com/products/jacket"]) expect(sourceLink(link)).toBe(link);
  });
  it.each([[undefined], [null], [""], [5], [{}], ["words"], ["https://"], ["file:///a.jpg"], ["javascript:alert(1)//https://a.b"], ["data:image/png;base64,AAAA"], [`https://a.com/${"x".repeat(2000)}`]])(
    "records nothing for %j",
    (link) => expect(sourceLink(link)).toBe(NO_SOURCE),
  );
});
