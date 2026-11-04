import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Router } from '@angular/router';

@Component({
  selector: 'app-marketing',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './marketing.html',
  styleUrl: './marketing.scss',
})
export class MarketingComponent {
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
      title: 'Enterprise-Grade Security',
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
    {
      icon: '📜',
      title: 'Scan History & Auth',
      description:
        'JWT authentication, bcrypt(12) password hashing, JWT HS256 tokens, user-isolated scan history with pagination',
    },
    {
      icon: '📚',
      title: 'OpenAPI Documentation',
      description:
        'Full Swagger UI at /api-docs with interactive API explorer and request/response schemas',
    },
  ];

  stats = [
    { value: '6', label: 'Security Headers' },
    { value: '74', label: 'Tests Passing' },
    { value: '6', label: 'Headers Scored' },
    { value: '100%', label: 'Test Coverage' },
  ];

  private router = inject(Router);

  scrollToScan(): void {
    this.router.navigate(['/scan']);
  }
}
