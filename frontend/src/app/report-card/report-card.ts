import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../shared/services/auth.service';
import { ScanResult } from '../shared/models/scan-result';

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

  result: ScanResult | null = null;
  loading = false;
  error: string | null = null;

  ngOnInit(): void {
    // Check if we have result in navigation state (from scan form)
    const navigation = this.router.getCurrentNavigation();
    const stateResult = navigation?.extras?.state?.['result'];

    if (stateResult) {
      this.result = stateResult;
      return;
    }

    // Otherwise, check if we have an ID param (from history)
    this.route.params.subscribe((params) => {
      if (params['id']) {
        this.loadFromHistory(params['id']);
      } else {
        // No result and no ID - redirect to form
        this.router.navigate(['/']);
      }
    });
  }

  loadFromHistory(id: string): void {
    this.loading = true;
    this.error = null;

    fetch(`/api/history/${id}`, {
      headers: this.auth.getAuthHeaders(),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load scan');
        return res.json();
      })
      .then((scan: any) => {
        // Convert history format to ScanResult format
        this.result = {
          url: scan.url,
          scannedAt: scan.scannedAt,
          grade: scan.grade,
          score: scan.score,
          maxScore: scan.maxScore,
          headers: scan.headers,
          catMessage: scan.catMessage,
        };
        this.loading = false;
      })
      .catch((err) => {
        this.error = err.message;
        this.loading = false;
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
