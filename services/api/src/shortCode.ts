import { randomInt } from "node:crypto";

export const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

// 62^7 is about 3.5 trillion possible codes, so collisions are very rare.
export const CODE_LENGTH = 7;

// Both generated codes and custom aliases must match this
export const CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

// Paths the app already uses, so nobody can take them as an alias
export const RESERVED_CODES = new Set(["api", "health", "assets", "favicon"]);

export function generateCode(length = CODE_LENGTH): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    // randomInt is unpredictable (unlike Math.random) and has no modulo bias
    code += BASE62[randomInt(BASE62.length)];
  }
  return code;
}
