import { describe, expect, it } from "vitest";
import { avatarGlyph, avatarSpec } from "@/lib/client/avatar";
import { EMPTY_LAUNCH_FIELDS, postsFunded, solToUnits, unitsToSol } from "@/lib/client/launch-form";

describe("avatar", () => {
  it("is deterministic per seed and differs across seeds", () => {
    expect(avatarSpec("pda-one")).toEqual(avatarSpec("pda-one"));
    expect(avatarSpec("pda-one")).not.toEqual(avatarSpec("pda-two"));
  });

  it("picks the first letter or digit and falls back to S", () => {
    expect(avatarGlyph("dev3pack", "Launch")).toBe("D");
    expect(avatarGlyph("", "launch")).toBe("L");
    expect(avatarGlyph("--", "")).toBe("S");
  });
});

describe("slider units", () => {
  it("round-trips decimal strings without float math", () => {
    expect(unitsToSol(5, 2)).toBe("0.05");
    expect(unitsToSol(10, 2)).toBe("0.1");
    expect(unitsToSol(100, 1)).toBe("10");
    expect(solToUnits("0.05", 2)).toBe(5);
    expect(solToUnits("1", 1)).toBe(10);
    expect(solToUnits("abc", 2)).toBeNull();
  });

  it("counts the posts a pool funds", () => {
    expect(postsFunded(EMPTY_LAUNCH_FIELDS)).toBe(20n);
    expect(postsFunded({ ...EMPTY_LAUNCH_FIELDS, reward: "" })).toBe(0n);
  });
});
