// A project's key starts each of its task identifiers, such as "JAP" in "JAP-3".

export const KEY_RULE = "A key is 2 to 10 letters or numbers, starting with a letter.";

export function normalizeKey(value: string): string {
  return value.trim().toUpperCase();
}

// Expects a key that has already been through normalizeKey.
export function isValidKey(value: string): boolean {
  return /^[A-Z][A-Z0-9]{1,9}$/.test(value);
}

// The first three letters of the name, with a number added if another project has them.
export function suggestKey(name: string, taken: string[]): string {
  const characters = name
    .normalize("NFD") // splits "é" into "e" and an accent, which the next line drops
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^[0-9]+/, "");
  const base = characters.length >= 2 ? characters.slice(0, 3) : "PRJ";

  let key = base;
  for (let n = 2; taken.includes(key); n++) key = `${base}${n}`;
  return key;
}

export function taskKey(projectKey: string, number: number): string {
  return `${projectKey}-${number}`;
}
