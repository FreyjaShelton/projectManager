import { TYPED_MENTION, type MentionQuery } from "./useMentionPopup";

// The mention being typed in a plain text box, if any.
export function textareaMention(box: HTMLTextAreaElement): MentionQuery | null {
  if (box.selectionStart !== box.selectionEnd) return null;
  const match = TYPED_MENTION.exec(box.value.slice(0, box.selectionStart));
  if (!match) return null;

  // A text box does not say where its characters are, so lay the same text out in a
  // copy of the box and measure that.
  const style = getComputedStyle(box);
  const copy = document.createElement("div");
  for (const name of ["width", "font", "letter-spacing", "line-height", "padding", "border", "box-sizing"]) {
    copy.style.setProperty(name, style.getPropertyValue(name));
  }
  copy.style.cssText += "position:absolute;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word";
  copy.textContent = box.value.slice(0, match.index);
  const mark = copy.appendChild(document.createElement("span"));
  mark.textContent = "#";
  document.body.appendChild(copy);
  const { offsetLeft, offsetTop, offsetHeight } = mark;
  copy.remove();

  const edge = box.getBoundingClientRect();
  return {
    text: match[1],
    from: match.index,
    left: edge.left + offsetLeft,
    top: edge.top + offsetTop + offsetHeight - box.scrollTop,
  };
}
