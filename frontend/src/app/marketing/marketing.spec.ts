import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GRADE_BOUNDARIES } from '../../../../backend/src/scan/scoring/constants';
import { MarketingComponent } from './marketing';

describe('MarketingComponent', () => {
  let component: MarketingComponent;
  let fixture: ComponentFixture<MarketingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MarketingComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(MarketingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // The transcript is the argument: a visitor audits this arithmetic on screen,
  // so the rows must sum to the printed score and the score must sit in the
  // grade band it is stamped with.
  it('demo transcript sums to its printed score and grade', () => {
    const { demo } = component;
    const total = demo.headers.reduce((sum, header) => sum + header.score, 0);
    expect(total).toBe(demo.score);
    expect(demo.headers.reduce((sum, header) => sum + header.maxScore, 0)).toBe(demo.maxScore);
    const band = GRADE_BOUNDARIES[demo.grade];
    expect(band, `no grade band for ${demo.grade}`).toBeDefined();
    expect(demo.score).toBeGreaterThanOrEqual(band!.min);
    expect(demo.score).toBeLessThanOrEqual(band!.max);
  });

  it('flags a URL without a scheme instead of navigating', () => {
    const navigate = vi.spyOn(component['router'], 'navigate');
    component.scanUrl = 'example.com';
    component.onScan();
    expect(component.scanError).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });
});
