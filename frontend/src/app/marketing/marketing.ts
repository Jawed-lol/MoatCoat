import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-marketing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './marketing.html',
  styleUrl: './marketing.scss',
})
export class MarketingComponent {
  private router = inject(Router);

  features = [
    {
      icon: '🛡️',
      title: 'Security Header Scanner',
      description:
        'Scans 6 critical security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy) with weighted scoring',
    },
    {
      icon: '📊',
      title: 'Weighted Scoring & Grades',
      description:
        'Smart scoring algorithm (CSP:30, HSTS:25, XFO:15, XCTO:10, RP:10, PP:10) producing A+ to F grades with color-coded results',
    },
    {
      icon: '🔒',
      title: 'Backend-Scored, Tamper-Proof',
      description:
        'SSRF protection, rate limiting, Helmet.js headers, CORS, input validation, bcrypt(12) hashing, JWT HS256 auth',
    },
    {
      icon: '📈',
      title: 'Score History & Charts',
      description:
        'Track security posture over time with Chart.js line charts showing grade bands and score trends per domain',
    },
    {
      icon: '🔄',
      title: 'Scheduled Scans',
      description:
        'Automate security monitoring with daily, weekly, or monthly recurring scans via cron worker',
    },
    {
      icon: '🔀',
      title: 'Compare & Share',
      description:
        'Side-by-side scan comparison with grade/score deltas, public shareable links, and revocable tokens',
    },
  ];

  stats = [
    { value: '6', label: 'Headers scored' },
    { value: '100', label: 'Max grade points' },
    { value: 'A+', label: 'Top grade' },
    { value: '100%', label: 'Test coverage' },
  ];

  scanUrl = '';
  loading = false;

  // Synthetic demo data for the grade preview — illustrative, labeled as such
  demo = {
    url: 'https://example.com',
    grade: 'B+',
    score: 87,
    maxScore: 100,
    catMessage: 'Your moat has a small leak — fix CSP and HSTS preload for an A!',
    headers: [
      { name: 'Content-Security-Policy', status: 'partial', score: 15, maxScore: 30 },
      { name: 'Strict-Transport-Security', status: 'partial', score: 20, maxScore: 25 },
      { name: 'X-Frame-Options', status: 'full', score: 15, maxScore: 15 },
      { name: 'X-Content-Type-Options', status: 'full', score: 10, maxScore: 10 },
      { name: 'Referrer-Policy', status: 'partial', score: 5, maxScore: 10 },
      { name: 'Permissions-Policy', status: 'zero', score: 0, maxScore: 10 },
    ],
  };

  onScan(): void {
    const url = this.scanUrl.trim();
    if (!url || !/^https?:\/\/.+/.test(url)) {
      return;
    }
    this.router.navigate(['/scan'], { state: { url } });
  }

  getGradeColor(score: number): string {
    if (score >= 90) return '#10b981';
    if (score >= 70) return '#f59e0b';
    return '#ef4444';
  }

  getStatusColor(status: string): string {
    return { full: '#10b981', partial: '#f59e0b', zero: '#ef4444' }[status] ?? '#64748b';
  }
}
