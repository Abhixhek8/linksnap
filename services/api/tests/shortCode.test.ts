import { BASE62, CODE_LENGTH, CODE_PATTERN, generateCode } from "../src/shortCode";

describe("generateCode", () => {
  it("has the default length and uses only base62 characters", () => {
    const code = generateCode();
    expect(code).toHaveLength(CODE_LENGTH);
    expect([...code].every((char) => BASE62.includes(char))).toBe(true);
  });

  it("accepts a custom length", () => {
    expect(generateCode(12)).toHaveLength(12);
  });

  it("does not repeat in 10,000 codes", () => {
    const codes = new Set(Array.from({ length: 10_000 }, () => generateCode()));
    expect(codes.size).toBe(10_000);
  });

  it("produces codes the redirect route accepts", () => {
    expect(generateCode()).toMatch(CODE_PATTERN);
  });
});
