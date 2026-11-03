import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../shared/services/api.service.ts';
import { ScanResult } from '../shared/models/scan-result.ts';

@Component({
  selector: 'app-share',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './share.html',
  styleUrl: './share.scss',
})
export class ShareComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  result: ScanResult | null = null;
  loading = true;
  error: string | null = null;

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      const token = params['token'];
      if (token) {
        this.loadSharedScan(token);
      } else {
        this.error = 'Invalid share link';
        this.loading = false;
      }
    });
  }

  loadSharedScan(token: string): void {
    this.loading = true;
    this.error = null;

    this.api.getSharedScan(token).subscribe({
      next: (scan: ScanResult) => {
        this.result = { ...scan, isShared: true };
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.error || 'Failed to load shared scan. Link may have expired.';
        this.loading = false;
      },
    });
  }

  getGradeClass(grade: string): string {
    const firstChar = grade[0];
    if (firstChar === 'A') return 'grade-a';
    if (firstChar === 'B') return 'grade-b';
    if (firstChar === 'C') return 'grade-c';
    if (firstChar === 'D') return 'grade-d';
    return 'grade-f';
  }

  getStatusClass(status: string): string {
    return `status-${status}`;
  }

  formatHeaderName(name: string): string {
    return name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  goBack(): void {
    this.router.navigate(['/']);
  }
}
