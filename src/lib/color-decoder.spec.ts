import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { ColorDecoder } from './color-decoder';

@Component({
  imports: [ColorDecoder],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="wrapper">
      <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
      <span
        colorDecoder
        [autoApply]="autoApply"
        [sampleInterval]="interval"
        (colorDecoded)="onColorDecoded($event)"
      >
        overlay
      </span>
    </div>
  `,
})
class TestHostComponent {
  autoApply = false;
  interval = 200;
  lastColor = '';
  colorHistory: string[] = [];

  onColorDecoded(color: string): void {
    this.lastColor = color;
    this.colorHistory.push(color);
  }
}

describe('ColorDecoder directive', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the directive on the host element', () => {
    const span = fixture.nativeElement.querySelector('[colorDecoder]');
    expect(span).toBeTruthy();
  });

  it('should render host content inside the directive element', () => {
    const span: HTMLElement = fixture.nativeElement.querySelector('[colorDecoder]');
    expect(span.textContent?.trim()).toBe('overlay');
  });

  it('should set aria-live="off" on the host element', () => {
    const span: HTMLElement = fixture.nativeElement.querySelector('[colorDecoder]');
    expect(span.getAttribute('aria-live')).toBe('off');
  });

  it('should initialise with no emitted color', () => {
    expect(host.lastColor).toBe('');
    expect(host.colorHistory.length).toBe(0);
  });

  it('should accept autoApply input without errors', () => {
    host.autoApply = true;
    fixture.detectChanges();
    // No error thrown — binding works
    expect(host.autoApply).toBe(true);
  });

  it('should accept sampleInterval input without errors', () => {
    host.interval = 100;
    fixture.detectChanges();
    expect(host.interval).toBe(100);
  });

  it('should not leak rAF after component is destroyed', () => {
    const spy = vi.spyOn(globalThis, 'cancelAnimationFrame');
    fixture.destroy();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
