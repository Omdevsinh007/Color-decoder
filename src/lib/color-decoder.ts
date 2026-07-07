import {
  Directive,
  ElementRef,
  DestroyRef,
  afterNextRender,
  input,
  output,
  inject,
} from '@angular/core';

import {
  invertRgb,
  rgbToHex,
  findVisualSource,
  samplePixelAt,
  mapToSourceCoords,
} from './color-utils';

/**
 * Attribute directive that samples the color beneath its host element
 * (from an ancestor / sibling `<video>` or `<img>`) and emits the
 * **complementary (opposite)** color so overlaid content stays readable.
 *
 * @example
 * ```html
 * <div class="video-wrapper">
 *   <video src="clip.mp4" autoplay></video>
 *   <p colorDecoder (colorDecoded)="textColor = $event" [autoApply]="true">
 *     Readable text
 *   </p>
 * </div>
 * ```
 */
@Directive({
  selector: '[colorDecoder]',
  standalone: true,
  host: {
    'aria-live': 'off',
  },
})
export class ColorDecoder {
  /**
   * When `true`, the directive automatically sets the host element's
   * CSS `color` property to the complementary color.
   */
  readonly autoApply = input(false);

  /**
   * Minimum time (ms) between two consecutive pixel samples.
   * Lower values give smoother updates but use more CPU.
   */
  readonly sampleInterval = input(200);

  /** Emits the complementary hex color string (e.g. `#00ffff`). */
  readonly colorDecoded = output<string>();

  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  private rafId = 0;
  private lastSampleTime = 0;
  private canvas: HTMLCanvasElement | OffscreenCanvas | null = null;
  private ctx:
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null = null;
  private lastEmittedHex = '';

  /** Cached visual source — re-discovered only when detached from DOM. */
  private cachedSource: HTMLVideoElement | HTMLImageElement | null = null;

  constructor() {
    afterNextRender(() => this.start());
  }

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  private start(): void {
    // Create a reusable 1×1 off-screen drawing surface.
    if (typeof OffscreenCanvas !== 'undefined') {
      this.canvas = new OffscreenCanvas(1, 1);
      this.ctx = this.canvas.getContext('2d');
    } else {
      this.canvas = document.createElement('canvas');
      this.canvas.width = 1;
      this.canvas.height = 1;
      this.ctx = this.canvas.getContext('2d');
    }

    if (!this.ctx) return;

    this.tick();

    this.destroyRef.onDestroy(() => this.dispose());
  }

  private dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;

    // Release references so the canvas buffer can be GC-ed promptly.
    this.canvas = null;
    this.ctx = null;
    this.cachedSource = null;
  }

  // ---------------------------------------------------------------------------
  // Sampling loop
  // ---------------------------------------------------------------------------

  private tick(): void {
    this.rafId = requestAnimationFrame((timestamp) => {
      if (timestamp - this.lastSampleTime >= this.sampleInterval()) {
        this.lastSampleTime = timestamp;
        this.sample();
      }
      this.tick();
    });
  }

  /**
   * Resolve the visual source, using a cached reference when possible.
   * Re-discovers the source only if the cached element is no longer
   * connected to the DOM.
   */
  private resolveSource(): HTMLVideoElement | HTMLImageElement | null {
    if (this.cachedSource && this.cachedSource.isConnected) {
      return this.cachedSource;
    }
    this.cachedSource = findVisualSource(this.el.nativeElement);
    return this.cachedSource;
  }

  private sample(): void {
    const host = this.el.nativeElement;
    const source = this.resolveSource();

    if (!source || !this.canvas || !this.ctx) return;

    // Don't sample if the video hasn't started rendering frames yet.
    if (
      source instanceof HTMLVideoElement &&
      (source.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
        source.videoWidth === 0)
    ) {
      return;
    }

    const elRect = host.getBoundingClientRect();
    const sourceRect = source.getBoundingClientRect();
    const { x, y } = mapToSourceCoords(elRect, sourceRect, source);

    const [r, g, b] = samplePixelAt(source, x, y, this.canvas, this.ctx);
    const [ir, ig, ib] = invertRgb(r, g, b);
    const hex = rgbToHex(ir, ig, ib);

    // Only emit when the color actually changes to avoid unnecessary updates.
    if (hex !== this.lastEmittedHex) {
      this.lastEmittedHex = hex;
      this.colorDecoded.emit(hex);

      if (this.autoApply()) {
        host.style.color = hex;
      }
    }
  }
}
