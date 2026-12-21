import { readFileSync } from 'node:fs';

/** A recorded CLI output as lines (research R5). A leading `#` line is a comment the parsers skip as non-JSON. */
export function fixtureLines(name: string): string[] {
  const text = readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');
  return text.split('\n').filter((line) => line.trim() !== '');
}

/** Split a two-turn recording at each line that ends a turn. */
export function turnsOf(lines: string[], isLast: (line: string) => boolean): string[][] {
  const turns: string[][] = [[]];
  for (const line of lines) {
    turns.at(-1)!.push(line);
    if (isLast(line)) turns.push([]);
  }
  return turns.filter((t) => t.length > 0);
}
