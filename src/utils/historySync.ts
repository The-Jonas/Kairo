import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

// Excalidraw only records an updateScene({captureUpdate: IMMEDIATELY}) in undo history for elements
// already present in its store snapshot. Elements it changed internally (e.g. a freshly pasted image)
// are "uncommitted" and such edits silently skip history, so Ctrl+Z does nothing.
// Selecting the freedraw tool makes Excalidraw commit the current scene to that snapshot; we then
// restore the previous tool right away. Await this before an updateScene that must be undoable.
export async function syncHistorySnapshot(api: ExcalidrawImperativeAPI) {
  const prevTool = api.getAppState().activeTool.type;
  api.setActiveTool({ type: "freedraw" });
  api.setActiveTool({ type: prevTool as "selection" });
  await new Promise((r) => setTimeout(r, 50));
}
