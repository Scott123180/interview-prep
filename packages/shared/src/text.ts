const ELLIPSIS = '…';

/** At most `max` characters, cut at the last space before the limit and ended with an ellipsis (026, D-442). */
export function cutText(text: string, max: number): string {
  if (text.length <= max) return text;
  const room = text.slice(0, max - ELLIPSIS.length);
  const space = room.lastIndexOf(' ');
  return `${(space > 0 ? room.slice(0, space) : room).trimEnd()}${ELLIPSIS}`;
}
