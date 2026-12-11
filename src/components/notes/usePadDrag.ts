import { useEffect } from "react";
import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { NOTE_COLORS, NOTE_SIZES, createStickyElements, noteKind, type NoteEl } from "./noteModel";
import { PAD_INSET, PAD_M, PAD_TITLE_H } from "./padArt";

/**
 * Pressing on a pad's stack and dragging peels off a new sticky note (the pad stays).
 * While dragging, a DOM "sheet" follows the cursor (peel animation + tilt + shadow);
 * the real element is created on release.
 */
export function usePadDrag(api: ExcalidrawImperativeAPI | null, placeholder: string) {
  useEffect(() => {
    if (!api) return;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as HTMLElement).tagName !== "CANVAS") return;
      const st = api.getAppState();
      if (st.activeTool.type !== "selection") return;
      const z = st.zoom.value;
      const p = { x: (e.clientX - st.offsetLeft) / z - st.scrollX, y: (e.clientY - st.offsetTop) / z - st.scrollY };
      const pad = (api.getSceneElements() as unknown as NoteEl[]).find((el) => {
        if (el.isDeleted || el.locked || noteKind(el) !== "pad") return false;
        const s = NOTE_SIZES[el.customData?.size ?? "M"];
        const sx = el.x + PAD_M + PAD_INSET, sy = el.y + PAD_M + PAD_TITLE_H;
        return p.x >= sx && p.x <= sx + s && p.y >= sy && p.y <= sy + s * 0.84;
      });
      if (!pad) return;
      e.preventDefault();
      e.stopPropagation();

      const { size = "M", color = NOTE_COLORS[0], round = true } = pad.customData ?? {};
      const s = NOTE_SIZES[size];
      const start = { x: pad.x + PAD_M + PAD_INSET, y: pad.y + PAD_M + PAD_TITLE_H }; // sheet top-left, scene
      const toScreen = (sx: number, sy: number) => ({
        x: (sx + st.scrollX) * z + st.offsetLeft, y: (sy + st.scrollY) * z + st.offsetTop,
      });
      let sheet: HTMLDivElement | null = null;
      let pos = start;
      let lastX = e.clientX;

      const place = (tilt: number) => {
        if (!sheet) return;
        const sc = toScreen(pos.x, pos.y);
        sheet.style.transform = `translate(${sc.x}px, ${sc.y}px) rotate(${tilt}deg)`;
      };
      const onMove = (m: PointerEvent) => {
        const d = { x: (m.clientX - e.clientX) / z, y: (m.clientY - e.clientY) / z };
        if (!sheet) {
          if (Math.hypot(d.x, d.y) < 4) return;
          sheet = document.createElement("div");
          sheet.className = "kairo-peel";
          sheet.style.cssText = `width:${s * z}px;height:${s * z}px;border-radius:${round ? 14 * z : 0}px;--peel-color:${color}`;
          sheet.innerHTML = '<i class="kairo-peel-sheet"></i>';
          document.body.appendChild(sheet);
        }
        pos = { x: start.x + d.x, y: start.y + d.y };
        place(Math.max(-9, Math.min(9, (m.clientX - lastX) * 0.9)));
        lastX = m.clientX;
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        sheet?.remove();
        const sel: Record<string, true> = {};
        let groups: Record<string, true> = {};
        if (sheet) {
          const made = createStickyElements(pos.x + s / 2, pos.y + s / 2, color, size, placeholder, round);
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
        api.updateScene({ appState: { selectedElementIds: sel, selectedGroupIds: groups } as never });
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [api, placeholder]);
}
