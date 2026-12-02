export function fold(s: string): string {
  let out = "";
  for (const ch of s) {
    out += ch.length === 1 ? ch.normalize("NFD").charAt(0).toLowerCase() : ch;
  }
  return out;
}
