import { useEffect } from "react";
import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { isLightHex } from "../element-toolbar/shared";
import {
  NOTE_COLORS,
  createStickyElements,
  noteKind,
  type NoteEl,
} from "./noteModel";
import { padGeometry } from "./padArt";

/**
 * Pressing on a pad's stack and dragging peels off a new sticky note (the pad stays).
 * While dragging, a DOM "sheet" follows the cursor (peel animation + tilt + shadow + inherited tags);
 * the real element is created on release inheriting color, size, shape, and tags.
 */
export function usePadDrag(api: ExcalidrawImperativeAPI | null, _placeholder: string) {
  useEffect(() => {
    if (!api) return;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as HTMLElement).tagName !== "CANVAS") return;
      const st = api.getAppState();
      if (st.activeTool.type !== "selection") return;
      const z = st.zoom.value;
      const p = {
        x: (e.clientX - st.offsetLeft) / z - st.scrollX,
        y: (e.clientY - st.offsetTop) / z - st.scrollY,
      };
      const pad = (api.getSceneElements() as unknown as NoteEl[]).find((el) => {
        if (el.isDeleted || el.locked || noteKind(el) !== "pad") return false;
        const g = padGeometry(el);
        return (
          p.x >= g.stackX &&
          p.x <= g.stackX + g.stackW &&
          p.y >= g.stackY &&
          p.y <= g.stackY + g.stackH
        );
      });
      if (!pad) return;
      e.preventDefault();
      e.stopPropagation();

      const g = padGeometry(pad);
      const {
        color = NOTE_COLORS[0],
        round = false,
        tags = [],
      } = pad.customData ?? {};
      const sw = g.stackW;
      const sh = g.stackH;
      const start = { x: g.stackX, y: g.stackY };
      const startScrollX = st.scrollX;
      const startScrollY = st.scrollY;
      const toScreen = (sx: number, sy: number) => {
        const cur = api.getAppState();
        return {
          x: (sx + cur.scrollX) * cur.zoom.value + cur.offsetLeft,
          y: (sy + cur.scrollY) * cur.zoom.value + cur.offsetTop,
        };
      };
      let sheet: HTMLDivElement | null = null;
      let pos = start;
      let lastX = e.clientX;

      const place = (tilt: number) => {
        if (!sheet) return;
        const sc = toScreen(pos.x, pos.y);
        sheet.style.transform = `translate(${sc.x}px, ${sc.y}px) rotate(${tilt}deg)`;
      };

      const onMove = (m: PointerEvent) => {
        const cur = api.getAppState();
        const d = {
          x: (m.clientX - e.clientX) / z - (cur.scrollX - startScrollX),
          y: (m.clientY - e.clientY) / z - (cur.scrollY - startScrollY),
        };
        if (!sheet) {
          if (Math.hypot(d.x, d.y) < 4) return;
          window.dispatchEvent(new CustomEvent("kairo-pad-drag", { detail: { padId: pad.id } }));
          sheet = document.createElement("div");
          sheet.className = "kairo-peel";
          sheet.style.cssText = `width:${sw * z}px;height:${sh * z}px;border-radius:${round ? 14 * z : 2 * z}px;--peel-color:${color}`;
          const inner = document.createElement("i");
          inner.className = "kairo-peel-sheet";
          if (tags.length > 0) {
            const chips = document.createElement("div");
            chips.className = "kairo-peel-tags";
            chips.style.fontSize = `${Math.max(8, 11 * z)}px`;
            for (const g of tags) {
              const chip = document.createElement("span");
              chip.className = "kairo-note-chip";
              chip.style.background = g.color;
              chip.style.color = isLightHex(g.color) ? "#0f172a" : "#ffffff";
              chip.textContent = g.text;
              chips.appendChild(chip);
            }
            inner.appendChild(chips);
          }
          sheet.appendChild(inner);
          document.body.appendChild(sheet);
        }
        pos = { x: start.x + d.x, y: start.y + d.y };
        place(Math.max(-9, Math.min(9, (m.clientX - lastX) * 0.85)));
        lastX = m.clientX;
      };

      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        if (sheet) {
          window.dispatchEvent(new CustomEvent("kairo-pad-drag", { detail: { padId: null } }));
        }
        sheet?.remove();
        const sel: Record<string, true> = {};
        let groups: Record<string, true> = {};
        if (sheet) {
          const made = createStickyElements(
            pos.x + sw / 2,
            pos.y + sh / 2,
            color,
            g.size,
            "",
            g.shape,
            tags,
            round,
            { w: sw, h: sh }
          );
          api.updateScene({
            elements: [...api.getSceneElements(), ...made] as never,
            captureUpdate: CaptureUpdateAction.IMMEDIATELY,
          });
          sel[made[0].id] = true;
        } else {
          // plain click: select the whole pad
          for (const el of api.getSceneElements() as unknown as NoteEl[]) {
            if (el.groupIds?.some((g) => pad.groupIds?.includes(g))) sel[el.id] = true;
          }
          groups = Object.fromEntries((pad.groupIds ?? []).map((g) => [g, true as const]));
        }
        api.updateScene({
          appState: { selectedElementIds: sel, selectedGroupIds: groups } as never,
        });
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [api, _placeholder]);
}
