/**
 * Pure color utility functions for the color-decoder library.
 * No Angular dependencies — easy to test and reuse.
 */

/** Invert an RGB triplet to produce the complementary color. */
export function invertRgb(
  r: number,
  g: number,
  b: number,
): [number, number, number] {
  return [255 - r, 255 - g, 255 - b];
}

/** Convert an RGB triplet to a `#rrggbb` hex string. */
export function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((c) => Math.max(0, Math.min(255, Math.round(c))))
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Walk up the DOM from `el` looking for the nearest `<video>` or `<img>`.
 *
 * Search order for each ancestor:
 *  1. Is the ancestor itself a video / img?
 *  2. Does it contain a direct-child video / img?
 *
 * Returns `null` when no visual source is found.
 */
export function findVisualSource(
  el: HTMLElement,
): HTMLVideoElement | HTMLImageElement | null {
  let current: HTMLElement | null = el.parentElement;

  while (current) {
    if (current instanceof HTMLVideoElement) return current;
    if (current instanceof HTMLImageElement) return current;

    const video = current.querySelector<HTMLVideoElement>(':scope > video');
    if (video) return video;

    const img = current.querySelector<HTMLImageElement>(':scope > img');
    if (img) return img;

    current = current.parentElement;
  }

  return null;
}

/**
 * Sample a single pixel from `source` at coordinates (`x`, `y`).
 *
 * **Optimisation**: Instead of drawing the full frame, we use the
 * 9-argument `drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh)` overload
 * to crop a 1×1 region from the source directly onto a 1×1 canvas.
 * This avoids allocating / blitting a full-resolution bitmap.
 */
export function samplePixelAt(
  source: HTMLVideoElement | HTMLImageElement,
  x: number,
  y: number,
  canvas: HTMLCanvasElement | OffscreenCanvas,
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
): [number, number, number] {
  const width =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source.naturalWidth;
  const height =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source.naturalHeight;

  if (width === 0 || height === 0) {
    return [0, 0, 0];
  }

  // Clamp coordinates to source bounds.
  const sx = Math.max(0, Math.min(Math.round(x), width - 1));
  const sy = Math.max(0, Math.min(Math.round(y), height - 1));

  // Keep the canvas at 1×1 — only resize if it isn't already.
  if (canvas.width !== 1 || canvas.height !== 1) {
    canvas.width = 1;
    canvas.height = 1;
  }

  // Draw only the 1×1 region we care about.
  ctx.drawImage(source, sx, sy, 1, 1, 0, 0, 1, 1);

  const pixel = ctx.getImageData(0, 0, 1, 1).data;
  return [pixel[0], pixel[1], pixel[2]];
}

/**
 * Map a point from the element's bounding-box coordinate space
 * to the source media's intrinsic (natural) coordinate space.
 */
export function mapToSourceCoords(
  elRect: DOMRect,
  sourceRect: DOMRect,
  source: HTMLVideoElement | HTMLImageElement,
): { x: number; y: number } {
  const centerX = elRect.left + elRect.width / 2;
  const centerY = elRect.top + elRect.height / 2;

  const relX = centerX - sourceRect.left;
  const relY = centerY - sourceRect.top;

  const naturalWidth =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source.naturalWidth;
  const naturalHeight =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source.naturalHeight;

  const scaleX = naturalWidth / sourceRect.width;
  const scaleY = naturalHeight / sourceRect.height;

  return { x: relX * scaleX, y: relY * scaleY };
}
