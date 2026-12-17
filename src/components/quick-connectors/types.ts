export type Side = "top" | "right" | "bottom" | "left";

export interface SimpleEl {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
  isDeleted?: boolean;
  locked?: boolean;
  containerId?: string | null;
  boundElements?: readonly { id: string; type: string }[] | null;
  points?: readonly [number, number][];
  roundness?: { type: number; value?: number } | null;
  elbowed?: boolean;
  startBinding?: {
    elementId: string;
    focus: number;
    gap: number;
    fixedPoint?: [number, number] | null;
  } | null;
  endBinding?: {
    elementId: string;
    focus: number;
    gap: number;
    fixedPoint?: [number, number] | null;
  } | null;
  version?: number;
  versionNonce?: number;
  updated?: number;
}
