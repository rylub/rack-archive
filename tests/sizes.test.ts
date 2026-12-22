import { describe, expect, it } from "vitest";
import { tallySizes } from "@/lib/sizes";

describe("tallySizes", () => {
  it("counts case-insensitively, most common first, skipping blanks", () => {
    expect(tallySizes(["m", "M", "L", null, " ", "s", "l", "M"])).toEqual([
      { size: "M", n: 3 },
      { size: "L", n: 2 },
      { size: "S", n: 1 },
    ]);
  });
  it("is empty with no sizes", () => expect(tallySizes([null, ""])).toEqual([]));
});
