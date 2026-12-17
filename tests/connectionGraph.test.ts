import assert from "node:assert/strict";
import test from "node:test";
import {
  getConnectedSubgraph,
  getElementsBounds,
  hasConnections,
  type GraphEl,
} from "../src/utils/connectionGraph.ts";

const makeRect = (id: string, x: number, y: number): GraphEl => ({
  id,
  type: "rectangle",
  x,
  y,
  width: 200,
  height: 100,
});

const makeText = (id: string, containerId: string, text: string): GraphEl => ({
  id,
  type: "text",
  x: 0,
  y: 0,
  width: 80,
  height: 20,
  containerId,
  text,
});

const makeArrow = (id: string, from: string, to: string): GraphEl => ({
  id,
  type: "arrow",
  x: 100,
  y: 50,
  width: 200,
  height: 0,
  points: [
    [0, 0],
    [200, 0],
  ],
  startBinding: { elementId: from },
  endBinding: { elementId: to },
});

test("getConnectedSubgraph traverses direct neighbors vs full chain", () => {
  const elements: GraphEl[] = [
    makeRect("A", 0, 0),
    makeText("tA", "A", "Clue A"),
    makeRect("B", 300, 0),
    makeText("tB", "B", "Room B"),
    makeRect("C", 600, 0),
    makeRect("Isolated", 0, 400),
    makeArrow("eAB", "A", "B"),
    makeText("teAB", "eAB", "unlocks"),
    makeArrow("eBC", "B", "C"),
  ];

  const direct = getConnectedSubgraph(elements, ["tA"], 1);
  assert.deepEqual([...direct.nodeIds].sort(), ["A", "B"]);
  assert.deepEqual([...direct.edgeIds], ["eAB"]);
  assert.equal(direct.neighbors.length, 1);
  assert.equal(direct.neighbors[0].nodeId, "B");
  assert.equal(direct.neighbors[0].edgeLabel, "unlocks");
  assert.equal(direct.neighbors[0].direction, "out");

  const full = getConnectedSubgraph(elements, ["A"], Infinity);
  assert.deepEqual([...full.nodeIds].sort(), ["A", "B", "C"]);
  assert.deepEqual([...full.edgeIds].sort(), ["eAB", "eBC"]);
  assert.equal(full.allIds.has("Isolated"), false);
  assert.equal(full.allIds.has("teAB"), true);

  assert.equal(hasConnections(elements, "A"), true);
  assert.equal(hasConnections(elements, "Isolated"), false);
});

test("getElementsBounds computes bounding box across nodes and arrow points", () => {
  const elements: GraphEl[] = [
    makeRect("A", 10, 20),
    makeRect("B", 300, 150),
  ];
  const bounds = getElementsBounds(elements, new Set(["A", "B"]));
  assert.deepEqual(bounds, { minX: 10, minY: 20, maxX: 500, maxY: 250 });
});
