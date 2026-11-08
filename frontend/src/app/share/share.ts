import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../shared/services/api.service.ts';
import { ScanResult } from '../shared/models/scan-result.ts';
import { stampClass, statusClass } from '../shared/grade-stamp.ts';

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
  private cdr = inject(ChangeDetectorRef);

  result: ScanResult | null = null;
  loading = true;
  error: string | null = null;

  readonly stampClass = stampClass;
  readonly statusClass = statusClass;

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      const token = params['token'];
      if (token) {
        this.loadSharedScan(token);
      } else {
        this.error = 'Invalid share link';
        this.loading = false;
        this.cdr.markForCheck();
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
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.error = err.error?.error || 'Failed to load shared scan. Link may have expired.';
        this.loading = false;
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
