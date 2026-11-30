// Offsets are UTF-16 positions in the original passage, as in the connected reader.
export function passageSelection(passage, selection) {
  if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  if (!passage.contains(range.startContainer) || !passage.contains(range.endContainer)) return null;
  const text = range.toString();
  if (!text.trim()) return null;
  const prefix = passage.ownerDocument.createRange();
  prefix.selectNodeContents(passage);
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length;
  const end = start + text.length;
  return passage.textContent.slice(start, end) === text ? { start, end, text } : null;
}
