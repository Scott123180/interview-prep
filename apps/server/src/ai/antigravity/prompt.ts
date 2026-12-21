/** `agy` has no system prompt flag (D-067): the preamble and system prompt lead the first message. */
export function withInstructions(preamble: string, system: string, message: string): string {
  return `<instructions>\n${preamble}\n\n${system}\n</instructions>\n\n${message}`;
}
