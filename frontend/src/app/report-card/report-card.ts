import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../shared/services/auth.service.ts';
import { ApiService } from '../shared/services/api.service.ts';
import { ScanService } from '../shared/services/scan.service.ts';
import { ScanResult } from '../shared/models/scan-result.ts';
import { stampClass, statusClass } from '../shared/grade-stamp.ts';

@Component({
  selector: 'app-report-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './report-card.html',
  styleUrl: './report-card.scss',
})
export class ReportCardComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  private api = inject(ApiService);
  private scanService = inject(ScanService);
  private cdr = inject(ChangeDetectorRef);

  readonly stampClass = stampClass;
  readonly statusClass = statusClass;

  result: ScanResult | null = null;
  loading = false;
  error: string | null = null;

  /** The named header whose erratum slip is open. */
  selected: string | null = null;
  reInspecting = false;

  ngOnInit(): void {
    // Priority 1: Check navigation state (from scan form)
    const stateResult = (history.state as { result?: ScanResult })?.result;
    if (stateResult) {
      this.result = stateResult;
      return;
    }

    // Priority 3: Check for ID param (from history)
    this.route.params.subscribe((params) => {
      if (params['id']) {
        this.loadFromHistory(params['id']);
      } else {
        // No result and no ID - redirect to form
        this.router.navigate(['/']);
      }
      this.cdr.markForCheck();
    });
  }

  loadFromHistory(id: string): void {
    this.loading = true;
    this.error = null;

    this.api.getScanById(id).subscribe({
      next: (scan: ScanResult) => {
        this.result = scan;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.error = err.error?.error || 'Failed to load scan';
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  /** Opening a row's slip; clicking the same row closes it. */
  select(name: string): void {
    this.selected = this.selected === name ? null : name;
  }

  /** The erratum slip: the citation and the fix for the open row. */
  get selectedHeader() {
    return this.result?.headers.find((h) => h.name === this.selected) ?? null;
  }

  /** Re-inspect the same URL and stamp the new grade over the old one. */
  reInspect(): void {
    if (!this.result || this.reInspecting) return;
    this.reInspecting = true;
    this.error = null;

    this.scanService.scan({ url: this.result.url }, this.auth.getAuthHeaders()).subscribe({
      next: (result) => {
        this.result = result;
        this.reInspecting = false;
        this.selected = null;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.error = err.error?.error || 'Re-inspection failed';
        this.reInspecting = false;
        this.cdr.markForCheck();
      },
    });
  }

  formatHeaderName(name: string): string {
    return name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  goBack(): void {
    this.router.navigate(['/']);
  }
}
