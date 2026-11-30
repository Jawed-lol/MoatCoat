import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { Observable, of } from 'rxjs';
import { ShareComponent } from './share';
import { ScanResult } from '../shared/models/scan-result.ts';

describe('ShareComponent', () => {
  let component: ShareComponent;
  let fixture: ComponentFixture<ShareComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShareComponent],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ShareComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // A link with no token cannot name a scan, so the sheet reports that instead
  // of requesting one: a request would fail the same way and read worse.
  it('reports an invalid link when the route carries no token', () => {
    expect(component.error).toBe('Invalid share link');
    expect(component.loading).toBe(false);
    expect(component.result).toBeNull();
  });

  // The shared sheet is the one surface a visitor without an account reads, so
  // it must publish the grade the server stamped rather than deriving its own.
  it('publishes the server-stamped grade and score on a shared scan', () => {
    const scan: ScanResult = {
      url: 'https://example.com/',
      scannedAt: '2026-11-30T12:02:44.805Z',
      grade: 'B+',
      score: 87,
      maxScore: 100,
      gradeMessage: 'Good posture — a couple of headers are holding you back.',
      headers: [],
    };

    const api = component['api'] as unknown as { getSharedScan: () => Observable<ScanResult> };
    const request = of(scan);
    vi.spyOn(api, 'getSharedScan').mockReturnValue(request);

    component.loadSharedScan('token');

    expect(component.result).toEqual({ ...scan, isShared: true });
    expect(component.loading).toBe(false);
    expect(component.error).toBeNull();
  });
});
