import { describe, expect, it } from "vitest";
import { claimCode } from "@/lib/shared/claim-code";

describe("claimCode", () => {
  it("prefixes the first 8 characters of the wallet", () => {
    expect(claimCode("9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin")).toBe("SB-9xQeWvG8");
  });
});
