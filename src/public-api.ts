/*
 * Public API Surface of color-decoder
 */

export { ColorDecoder } from './lib/color-decoder';
export {
  invertRgb,
  rgbToHex,
  findVisualSource,
  samplePixelAt,
  mapToSourceCoords,
} from './lib/color-utils';
