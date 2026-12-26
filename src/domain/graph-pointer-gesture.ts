export type SvgCanvasPoint = { x: number; y: number };

/** True only for the pointer that began the active canvas gesture. */
export function isMatchingPointerId(activePointerId: number | null, eventPointerId: number): boolean {
  return activePointerId !== null && activePointerId === eventPointerId;
}

/** Convert viewport coordinates to the SVG viewBox coordinate space. */
export function clientToSvgPoint(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
  viewBoxHeight: number,
): SvgCanvasPoint {
  const matrix = svg.getScreenCTM();
  if (matrix) {
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const local = point.matrixTransform(matrix.inverse());
    return { x: local.x, y: local.y };
  }
  const rect = svg.getBoundingClientRect();
  return {
    x: (clientX - rect.left) * 900 / Math.max(1, rect.width),
    y: (clientY - rect.top) * viewBoxHeight / Math.max(1, rect.height),
  };
}
