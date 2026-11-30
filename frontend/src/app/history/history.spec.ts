import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HistoryComponent } from './history';
import { Chart } from 'chart.js';

describe('HistoryComponent', () => {
  let component: HistoryComponent;
  let fixture: ComponentFixture<HistoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistoryComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HistoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('destroys the chart when the component is torn down', () => {
    // Navigating away used to leave the Chart instance alive: the canvas is gone
    // with the DOM, but Chart.js keeps its listeners and animation frame.
    const destroyed = { destroy: vi.fn() };
    component['chart'] = destroyed as unknown as Chart;

    fixture.destroy();

    expect(destroyed.destroy).toHaveBeenCalledOnce();
    expect(component['chart']).toBeNull();
  });

  it('is safe to destroy when no chart was ever opened', () => {
    component['chart'] = null;
    expect(() => fixture.destroy()).not.toThrow();
    expect(component['chart']).toBeNull();
  });
});