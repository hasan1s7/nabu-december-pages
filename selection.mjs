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

// Rebuild a selection after the reader has rendered new text nodes at the same source.
export function restorePassageSelection(passage, selection, span) {
  if (!selection || passage.textContent.slice(span.start, span.end) !== span.text) return false;
  const doc=passage.ownerDocument, nodes=doc.createTreeWalker(passage, NodeFilter.SHOW_TEXT), range=doc.createRange();
  let node, offset=0, started=false;
  while ((node=nodes.nextNode())) {
    const end=offset+node.length;
    if (!started && span.start < end) {range.setStart(node,span.start-offset);started=true;}
    if (started && span.end <= end) {
      range.setEnd(node,span.end-offset);selection.removeAllRanges();selection.addRange(range);return true;
    }
    offset=end;
  }
  return false;
}
