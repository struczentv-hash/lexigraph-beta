export type CameraTransform = { x: number; y: number; scale: number };
export type PinchPoint = { x: number; y: number };
export type PinchCameraStart = { distance: number; scale: number; worldX: number; worldY: number };

function midpoint(a: PinchPoint, b: PinchPoint): PinchPoint {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
function distance(a: PinchPoint, b: PinchPoint): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Capture the world-space point under the two-finger midpoint when a pinch begins. */
export function startPinchCamera(camera: CameraTransform, a: PinchPoint, b: PinchPoint): PinchCameraStart {
  const center = midpoint(a, b);
  return {
    distance: Math.max(1, distance(a, b)),
    scale: camera.scale,
    worldX: (center.x - camera.x) / camera.scale,
    worldY: (center.y - camera.y) / camera.scale,
  };
}

/** Scale around the moving midpoint while keeping the original world point beneath it. */
export function updatePinchCamera(
  start: PinchCameraStart,
  a: PinchPoint,
  b: PinchPoint,
  minScale = 0.45,
  maxScale = 3,
): CameraTransform {
  const center = midpoint(a, b);
  const scale = Math.min(maxScale, Math.max(minScale, start.scale * distance(a, b) / start.distance));
  return {
    scale,
    x: center.x - start.worldX * scale,
    y: center.y - start.worldY * scale,
  };
}
