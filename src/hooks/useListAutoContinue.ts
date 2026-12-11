import { useEffect } from "react";

// Auto-continue bulleted, numbered, and checklist items when pressing Enter inside Excalidraw's text editor
export function useListAutoContinue() {
  useEffect(() => {
    const onWysiwygKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        !target ||
        target.tagName !== "TEXTAREA" ||
        !target.classList.contains("excalidraw-wysiwyg")
      ) {
        return;
      }

      const ta = target as HTMLTextAreaElement;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const val = ta.value;
      const lineStart = val.lastIndexOf("\n", start - 1) + 1;
      const currentLine = val.slice(lineStart, start);

      const numMatch = currentLine.match(/^(\s*)(\d+)\.\s(.*)$/);
      const bulletMatch = currentLine.match(/^(\s*)(•|-|☐|☑)\s(.*)$/);

      if (!numMatch && !bulletMatch) return;

      e.preventDefault();
      e.stopPropagation();

      const setNativeValue = (nextVal: string, caretPos: number) => {
        const setter = Object.getOwnPropertyDescriptor(
          HTMLTextAreaElement.prototype,
          "value"
        )?.set;
        if (setter) {
          setter.call(ta, nextVal);
        } else {
          ta.value = nextVal;
        }
        ta.selectionStart = caretPos;
        ta.selectionEnd = caretPos;
        ta.dispatchEvent(new Event("input", { bubbles: true }));
      };

      if (numMatch) {
        const [, indent, numStr, rest] = numMatch;
        if (rest.trim() === "") {
          const nextVal = val.slice(0, lineStart) + val.slice(end);
          setNativeValue(nextVal, lineStart);
          return;
        }
        const nextPrefix = `\n${indent}${Number(numStr) + 1}. `;
        const nextVal = val.slice(0, start) + nextPrefix + val.slice(end);
        setNativeValue(nextVal, start + nextPrefix.length);
        return;
      }

      if (bulletMatch) {
        const [, indent, sym, rest] = bulletMatch;
        if (rest.trim() === "") {
          const nextVal = val.slice(0, lineStart) + val.slice(end);
          setNativeValue(nextVal, lineStart);
          return;
        }
        const nextSym = sym === "☑" ? "☐" : sym;
        const nextPrefix = `\n${indent}${nextSym} `;
        const nextVal = val.slice(0, start) + nextPrefix + val.slice(end);
        setNativeValue(nextVal, start + nextPrefix.length);
      }
    };

    document.addEventListener("keydown", onWysiwygKeyDown, true);
    return () => document.removeEventListener("keydown", onWysiwygKeyDown, true);
  }, []);
}
