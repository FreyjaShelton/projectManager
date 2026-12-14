import { describe, expect, it } from "vitest";
import { isValidKey, normalizeKey, suggestKey, taskKey } from "./projectKey";

describe("isValidKey", () => {
  it("accepts 2 to 10 letters or numbers that start with a letter", () => {
    for (const key of ["JA", "JAP", "WEB2", "ABCDEFGHIJ"]) expect(isValidKey(key), key).toBe(true);
    for (const key of ["J", "2AB", "JA-P", "JA P", "jap", "ABCDEFGHIJK", ""]) expect(isValidKey(key), key).toBe(false);
  });

  it("works on typed keys once they are tidied up", () => {
    expect(isValidKey(normalizeKey("  jap "))).toBe(true);
  });
});

describe("suggestKey", () => {
  it("takes the first three letters of the name", () => {
    expect(suggestKey("Website redesign", [])).toBe("WEB");
    expect(suggestKey("2027 taxes", [])).toBe("TAX");
    expect(suggestKey("Été à Paris", [])).toBe("ETE");
  });

  it("adds a number when the key is taken", () => {
    expect(suggestKey("Website copy", ["WEB"])).toBe("WEB2");
    expect(suggestKey("Website ads", ["WEB", "WEB2"])).toBe("WEB3");
  });

  it("falls back when the name has too few letters", () => {
    expect(suggestKey("A", [])).toBe("PRJ");
    expect(suggestKey("!!!", ["PRJ"])).toBe("PRJ2");
  });

  it("always suggests a valid key", () => {
    for (const name of ["x", "42", "a1", "日本", "Trip to Japan"]) expect(isValidKey(suggestKey(name, [])), name).toBe(true);
  });
});

describe("taskKey", () => {
  it("joins the project key and the task number", () => {
    expect(taskKey("JAP", 3)).toBe("JAP-3");
  });
});
