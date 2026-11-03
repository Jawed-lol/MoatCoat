import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../shared/services/auth.service';
import { CompareResult } from '../shared/models/scan-result';

@Component({
  selector: 'app-compare',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './compare.html',
  styleUrl: './compare.scss',
})
export class CompareComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  compareForm = this.fb.nonNullable.group({
    scanId1: ['', Validators.required],
    scanId2: ['', Validators.required],
  });

  result: CompareResult | null = null;
  loading = false;
  error: string | null = null;

  ngOnInit(): void {
    // Check for IDs in route params
    this.route.params.subscribe((params) => {
      if (params['id1'] && params['id2']) {
        this.compareForm.patchValue({
          scanId1: params['id1'],
          scanId2: params['id2'],
        });
        this.onCompare();
      }
    });
  }

  onCompare(): void {
    if (this.compareForm.invalid) {
      this.compareForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = null;
    this.result = null;

    const { scanId1, scanId2 } = this.compareForm.getRawValue();

    fetch(`/api/compare?scanId1=${scanId1}&scanId2=${scanId2}`, {
      headers: this.auth.getAuthHeaders(),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to compare scans');
        return res.json();
      })
      .then((data: CompareResult) => {
        this.result = data;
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

  getDeltaClass(delta: number | string): string {
    const num = typeof delta === 'string' ? parseInt(delta, 10) : delta;
    if (num > 0) return 'delta-positive';
    if (num < 0) return 'delta-negative';
    return 'delta-neutral';
  }

  goBack(): void {
    this.router.navigate(['/history']);
  }
}
