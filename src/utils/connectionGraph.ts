export interface GraphEl {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDeleted?: boolean;
  containerId?: string | null;
  startBinding?: { elementId?: string } | null;
  endBinding?: { elementId?: string } | null;
  boundElements?: readonly { id: string; type: string }[] | null;
  points?: readonly [number, number][];
  text?: string;
  name?: string | null;
  customData?: Record<string, unknown>;
}

export interface ConnectedNeighbor {
  nodeId: string;
  edgeId: string;
  edgeLabel: string;
  direction: "out" | "in" | "both";
}

export interface ConnectionSubgraph {
  seedNodeIds: Set<string>;
  nodeIds: Set<string>;
  edgeIds: Set<string>;
  allIds: Set<string>;
  neighbors: ConnectedNeighbor[];
}

export function resolveNodeId(id: string, byId: Map<string, GraphEl>): string {
  const el = byId.get(id);
  if (el?.containerId && byId.has(el.containerId)) {
    return el.containerId;
  }
  return id;
}

function getEdgeEndpoints(edge: GraphEl): [string | null, string | null] {
  const start = edge.startBinding?.elementId ?? null;
  const end = edge.endBinding?.elementId ?? null;
  return [start, end];
}

export function getElementLabel(el: GraphEl, allElements: readonly GraphEl[]): string {
  if (el.type === "text" && el.text) return el.text.trim();
  if (el.type === "frame" && el.name) return el.name.trim();
  const bound = allElements.find((e) => !e.isDeleted && e.type === "text" && e.containerId === el.id);
  if (bound?.text) return bound.text.trim();
  return "";
}

export function getConnectedSubgraph(
  elements: readonly GraphEl[],
  rawSeedIds: readonly string[],
  maxDepth = Infinity
): ConnectionSubgraph {
  const live = elements.filter((e) => !e.isDeleted);
  const byId = new Map<string, GraphEl>();
  for (const el of live) byId.set(el.id, el);

  const edges = live.filter((e) => e.type === "arrow" || e.type === "line");
  // Build adjacency: nodeId -> list of { otherId, edgeId, direction }
  const adj = new Map<string, { otherId: string; edgeId: string; direction: "out" | "in" }[]>();
  const addAdj = (from: string, to: string, edgeId: string, direction: "out" | "in") => {
    const list = adj.get(from);
    if (list) list.push({ otherId: to, edgeId, direction });
    else adj.set(from, [{ otherId: to, edgeId, direction }]);
  };

  for (const edge of edges) {
    const [a, b] = getEdgeEndpoints(edge);
    if (a && b && a !== b && byId.has(a) && byId.has(b)) {
      addAdj(a, b, edge.id, "out");
      addAdj(b, a, edge.id, "in");
    }
  }

  const seedNodeIds = new Set<string>();
  const seedEdgeIds = new Set<string>();
  for (const rawId of rawSeedIds) {
    const resolved = resolveNodeId(rawId, byId);
    const el = byId.get(resolved);
    if (!el) continue;
    if (el.type === "arrow" || el.type === "line") {
      seedEdgeIds.add(el.id);
      const [a, b] = getEdgeEndpoints(el);
      if (a && byId.has(a)) seedNodeIds.add(a);
      if (b && byId.has(b)) seedNodeIds.add(b);
    } else {
      seedNodeIds.add(resolved);
    }
  }

  const nodeIds = new Set<string>(seedNodeIds);
  const edgeIds = new Set<string>(seedEdgeIds);
  const queue: { id: string; depth: number }[] = [];
  for (const id of seedNodeIds) queue.push({ id, depth: 0 });

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.depth >= maxDepth) continue;
    const links = adj.get(curr.id);
    if (!links) continue;
    for (const link of links) {
      edgeIds.add(link.edgeId);
      if (!nodeIds.has(link.otherId)) {
        nodeIds.add(link.otherId);
        queue.push({ id: link.otherId, depth: curr.depth + 1 });
      }
    }
  }

  // Direct neighbors of the first seed (useful for the card details panel)
  const neighbors: ConnectedNeighbor[] = [];
  const firstSeed = seedNodeIds.values().next().value as string | undefined;
  if (firstSeed) {
    const directMap = new Map<string, ConnectedNeighbor>();
    for (const link of adj.get(firstSeed) ?? []) {
      const edgeEl = byId.get(link.edgeId);
      const label = edgeEl ? getElementLabel(edgeEl, live) : "";
      const existing = directMap.get(link.otherId);
      if (existing) {
        if (existing.direction !== link.direction) existing.direction = "both";
        if (!existing.edgeLabel && label) existing.edgeLabel = label;
      } else {
        directMap.set(link.otherId, {
          nodeId: link.otherId,
          edgeId: link.edgeId,
          edgeLabel: label,
          direction: link.direction,
        });
      }
    }
    neighbors.push(...directMap.values());
  }

  const allIds = new Set<string>([...nodeIds, ...edgeIds]);
  for (const el of live) {
    if (el.containerId && (nodeIds.has(el.containerId) || edgeIds.has(el.containerId))) {
      allIds.add(el.id);
    }
  }

  return { seedNodeIds, nodeIds, edgeIds, allIds, neighbors };
}

export function hasConnections(elements: readonly GraphEl[], id: string): boolean {
  const sub = getConnectedSubgraph(elements, [id], 1);
  return sub.edgeIds.size > 0;
}

export function getElementBox(el: GraphEl): { minX: number; minY: number; maxX: number; maxY: number } {
  if ((el.type === "arrow" || el.type === "line") && el.points && el.points.length > 0) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [px, py] of el.points) {
      const gx = el.x + px;
      const gy = el.y + py;
      if (gx < minX) minX = gx;
      if (gy < minY) minY = gy;
      if (gx > maxX) maxX = gx;
      if (gy > maxY) maxY = gy;
    }
    return { minX, minY, maxX, maxY };
  }
  return {
    minX: Math.min(el.x, el.x + el.width),
    minY: Math.min(el.y, el.y + el.height),
    maxX: Math.max(el.x, el.x + el.width),
    maxY: Math.max(el.y, el.y + el.height),
  };
}

export function getElementsBounds(
  elements: readonly GraphEl[],
  ids: ReadonlySet<string>
): { minX: number; minY: number; maxX: number; maxY: number } | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let found = false;

  for (const el of elements) {
    if (el.isDeleted || !ids.has(el.id)) continue;
    const b = getElementBox(el);
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
    found = true;
  }

  return found ? { minX, minY, maxX, maxY } : null;
}
