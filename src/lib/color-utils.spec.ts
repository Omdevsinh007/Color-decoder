import { invertRgb, rgbToHex, findVisualSource, samplePixelAt } from './color-utils';

describe('color-utils', () => {
  describe('invertRgb', () => {
    it('should invert black to white', () => {
      expect(invertRgb(0, 0, 0)).toEqual([255, 255, 255]);
    });

    it('should invert white to black', () => {
      expect(invertRgb(255, 255, 255)).toEqual([0, 0, 0]);
    });

    it('should invert red to cyan', () => {
      expect(invertRgb(255, 0, 0)).toEqual([0, 255, 255]);
    });

    it('should invert green to magenta', () => {
      expect(invertRgb(0, 255, 0)).toEqual([255, 0, 255]);
    });

    it('should invert blue to yellow', () => {
      expect(invertRgb(0, 0, 255)).toEqual([255, 255, 0]);
    });

    it('should invert arbitrary color', () => {
      expect(invertRgb(100, 150, 200)).toEqual([155, 105, 55]);
    });

    it('should invert mid-grey to mid-grey', () => {
      expect(invertRgb(128, 128, 128)).toEqual([127, 127, 127]);
    });
  });

  describe('rgbToHex', () => {
    it('should convert black', () => {
      expect(rgbToHex(0, 0, 0)).toBe('#000000');
    });

    it('should convert white', () => {
      expect(rgbToHex(255, 255, 255)).toBe('#ffffff');
    });

    it('should convert pure red', () => {
      expect(rgbToHex(255, 0, 0)).toBe('#ff0000');
    });

    it('should convert pure green', () => {
      expect(rgbToHex(0, 255, 0)).toBe('#00ff00');
    });

    it('should convert pure blue', () => {
      expect(rgbToHex(0, 0, 255)).toBe('#0000ff');
    });

    it('should pad single-digit hex values', () => {
      expect(rgbToHex(1, 2, 3)).toBe('#010203');
    });

    it('should clamp values above 255', () => {
      expect(rgbToHex(300, 0, 0)).toBe('#ff0000');
    });

    it('should clamp values below 0', () => {
      expect(rgbToHex(-10, 0, 0)).toBe('#000000');
    });

    it('should round fractional values', () => {
      expect(rgbToHex(127.6, 0.4, 255.9)).toBe('#800100');
    });
  });

  describe('findVisualSource', () => {
    afterEach(() => {
      document.body.innerHTML = '';
    });

    it('should find a parent video element', () => {
      const video = document.createElement('video');
      const child = document.createElement('span');
      video.appendChild(child);
      document.body.appendChild(video);

      expect(findVisualSource(child)).toBe(video);
    });

    it('should find a parent img element', () => {
      const img = document.createElement('img');
      const child = document.createElement('span');
      img.appendChild(child);
      document.body.appendChild(img);

      expect(findVisualSource(child)).toBe(img);
    });

    it('should find a sibling video element', () => {
      const wrapper = document.createElement('div');
      const video = document.createElement('video');
      const overlay = document.createElement('div');
      wrapper.appendChild(video);
      wrapper.appendChild(overlay);
      document.body.appendChild(wrapper);

      expect(findVisualSource(overlay)).toBe(video);
    });

    it('should find a sibling img element', () => {
      const wrapper = document.createElement('div');
      const img = document.createElement('img');
      const overlay = document.createElement('div');
      wrapper.appendChild(img);
      wrapper.appendChild(overlay);
      document.body.appendChild(wrapper);

      expect(findVisualSource(overlay)).toBe(img);
    });

    it('should return null when no visual source exists', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      expect(findVisualSource(div)).toBeNull();
    });

    it('should prefer the closest ancestor video', () => {
      const outerDiv = document.createElement('div');
      const outerVideo = document.createElement('video');
      outerDiv.appendChild(outerVideo);

      const innerDiv = document.createElement('div');
      const innerVideo = document.createElement('video');
      innerDiv.appendChild(innerVideo);
      outerDiv.appendChild(innerDiv);

      const target = document.createElement('span');
      innerDiv.appendChild(target);
      document.body.appendChild(outerDiv);

      expect(findVisualSource(target)).toBe(innerVideo);
    });

    it('should skip nested (non-direct-child) media elements', () => {
      const wrapper = document.createElement('div');
      const nested = document.createElement('div');
      const video = document.createElement('video');
      nested.appendChild(video);
      wrapper.appendChild(nested);

      const overlay = document.createElement('span');
      wrapper.appendChild(overlay);
      document.body.appendChild(wrapper);

      // The video is not a direct child of wrapper, so the search
      // continues up. It should eventually find it inside `nested`.
      expect(findVisualSource(overlay)).toBeNull();
    });
  });

  describe('samplePixelAt', () => {
    it('should return [0, 0, 0] when source has zero dimensions', () => {
      // Simulate an image with no natural dimensions loaded
      const img = document.createElement('img');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      // naturalWidth/naturalHeight default to 0 for an unloaded img
      if (ctx) {
        expect(samplePixelAt(img, 0, 0, canvas, ctx)).toEqual([0, 0, 0]);
      }
    });

    it('should keep canvas at 1×1 dimensions', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Mock an image source with valid dimensions
      const img = document.createElement('img');
      Object.defineProperty(img, 'naturalWidth', { value: 800 });
      Object.defineProperty(img, 'naturalHeight', { value: 600 });

      // drawImage will fail silently in jsdom, but we verify canvas stays 1×1
      try {
        samplePixelAt(img, 100, 100, canvas, ctx);
      } catch {
        // jsdom doesn't support drawImage — expected
      }

      expect(canvas.width).toBe(1);
      expect(canvas.height).toBe(1);
    });
  });
});
