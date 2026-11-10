import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { stampClass, statusClass } from '../shared/grade-stamp.ts';

@Component({
  selector: 'app-marketing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './marketing.html',
  styleUrl: './marketing.scss',
})
export class MarketingComponent {
  private router = inject(Router);

  // First two need no account; the last three are gated, so the page says so instead of
  // quietly selling one (PRODUCT.md: value before signup).
  features = [
    {
      title: 'Six headers, weighed',
      description:
        'CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy — the six that move your grade.',
    },
    {
      title: 'Arithmetic you can check',
      description:
        "The grade is the weights' sum, set on the server, so every transcript shows its own working.",
    },
    {
      title: 'Score History & Charts',
      description: 'Track security posture over time with grade bands and score trends per domain',
      account: true,
    },
    {
      title: 'Scheduled Scans',
      description:
        'Automate security monitoring with daily, weekly, or monthly recurring scans via cron worker',
      account: true,
    },
    {
      title: 'Compare & Share',
      description:
        'Side-by-side scan comparison with grade/score deltas, public shareable links, and revocable tokens',
      account: true,
    },
  ];

  readonly stampClass = stampClass;
  readonly statusClass = statusClass;

  scanUrl = '';
  loading = false;
  scanError = '';

  // Synthetic demo data for the grade preview — illustrative, labeled as such.
  // The rows must sum to `score`: a visitor checks this arithmetic. The grade and
  // message below are literals typed from GRADE_BOUNDARIES / GRADE_MESSAGES
  // (backend/src/scan/scoring/constants.ts) — there is no shared band list to
  // import, so this copy is checked by hand and will drift. Nothing here is
  // computed by the client.
  demo = {
    url: 'https://example.com',
    grade: 'B+',
    score: 87,
    maxScore: 100,
    message: 'Good posture — a couple of headers are holding you back.',
    headers: [
      { name: 'Content-Security-Policy', status: 'full', score: 30, maxScore: 30 },
      { name: 'Strict-Transport-Security', status: 'full', score: 25, maxScore: 25 },
      // ALLOW-FROM is not a recommended value: partial weight, not a fail.
      { name: 'X-Frame-Options', status: 'partial', score: 7, maxScore: 15 },
      { name: 'X-Content-Type-Options', status: 'full', score: 10, maxScore: 10 },
      { name: 'Referrer-Policy', status: 'full', score: 10, maxScore: 10 },
      // One restricted feature: partial weight under PP_CONSTANTS, not a fail.
      { name: 'Permissions-Policy', status: 'partial', score: 5, maxScore: 10 },
    ],
  };

  onScan(): void {
    const url = this.scanUrl.trim();
    if (!url || !/^https?:\/\/.+/.test(url)) {
      this.scanError = 'Enter a full URL, including https://.';
      return;
    }
    this.scanError = '';
    this.loading = true;
    // A rejected navigation must not strand the button on "Inspecting…".
    void this.router.navigate(['/scan'], { state: { url } }).catch(() => {
      this.loading = false;
    });
  }
}
