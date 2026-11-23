import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../shared/services/auth.service.ts';
import { ApiService } from '../shared/services/api.service.ts';
import { ScanService } from '../shared/services/scan.service.ts';
import { ScanResult } from '../shared/models/scan-result.ts';
import { formatHeaderName, stampClass, statusClass } from '../shared/grade-stamp.ts';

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
  readonly formatHeaderName = formatHeaderName;

  result: ScanResult | null = null;
  loading = false;
  error: string | null = null;

  /** The named header whose erratum slip is open. */
  selected: string | null = null;
  reInspecting = false;

  /** Public share link state: absent until a token is minted. */
  shareUrl: string | null = null;
  sharing = false;
  shareError: string | null = null;
  shareCopied = false;

  ngOnInit(): void {
    // Priority 1: Check navigation state (from scan form)
    const stateResult = (history.state as { result?: ScanResult })?.result;
    if (stateResult) {
      this.setResult(stateResult);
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
        this.setResult(scan);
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

  /** A new result carries its own share state: never show the previous scan's link. */
  private setResult(result: ScanResult): void {
    this.result = result;
    this.shareUrl = result.isPublic && result.shareToken ? this.linkFor(result.shareToken) : null;
    this.shareCopied = false;
    this.shareError = null;
  }

  private linkFor(token: string): string {
    return `${location.origin}/share/${token}`;
  }

  /** A non-2xx response was graded: say so, its headers may not be the site's. */
  get gradedErrorPage(): boolean {
    const code = this.result?.statusCode;
    return code !== undefined && (code < 200 || code >= 300);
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
        this.setResult(result);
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

  goBack(): void {
    this.router.navigate(['/']);
  }

  /** Accounts only: a scan exists to share once it has been saved. */
  get canShare(): boolean {
    return Boolean(this.result?._id) && this.auth.isAuthenticated();
  }

  createShare(): void {
    const id = this.result?._id;
    if (!id || this.sharing) return;

    this.sharing = true;
    this.shareError = null;
    this.api.createShare(id).subscribe({
      next: (res) => {
        this.shareUrl = this.linkFor(res.shareToken);
        this.sharing = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.shareError = err.error?.error || 'Failed to create share link';
        this.sharing = false;
        this.cdr.markForCheck();
      },
    });
  }

  revokeShare(): void {
    const id = this.result?._id;
    if (!id || this.sharing) return;

    this.sharing = true;
    this.shareError = null;
    this.api.revokeShare(id).subscribe({
      next: () => {
        this.shareUrl = null;
        this.sharing = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.shareError = err.error?.error || 'Failed to revoke share link';
        this.sharing = false;
        this.cdr.markForCheck();
      },
    });
  }

  copyShare(): void {
    if (!this.shareUrl) return;

    void navigator.clipboard
      .writeText(this.shareUrl)
      .then(() => {
        this.shareCopied = true;
        this.cdr.markForCheck();
      })
      .catch(() => {
        // Clipboard is blocked (insecure context, or denied). The link is
        // visible in the readonly input, so selection by hand still works.
        this.cdr.markForCheck();
      });
  }
}
