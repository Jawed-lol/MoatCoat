import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ScanService } from '../shared/services/scan.service.ts';
import { AuthService } from '../shared/services/auth.service.ts';
import { ScanRequest } from '../shared/models/scan-result.ts';

@Component({
  selector: 'app-scan-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './scan-form.html',
  styleUrl: './scan-form.scss',
})
export class ScanFormComponent {
  private fb = inject(FormBuilder);
  private scanService = inject(ScanService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  scanForm = this.fb.nonNullable.group({
    url: ['', [Validators.required, Validators.pattern('^https?://[^\\s/$.?#].[^\\s]*$')]],
  });
  loading = false;
  error: string | null = null;

  constructor() {
    // The landing page's "Inspect this site" hands its URL over: run it, don't ask twice.
    const url = (history.state as { url?: string } | null)?.url;
    if (url) {
      // Consume it, or pressing Back from the result would re-run the scan and trap the user.
      history.replaceState({ ...history.state, url: undefined }, '');
      this.scanForm.setValue({ url });
      this.onSubmit();
    }
  }

  onSubmit(): void {
    if (this.scanForm.invalid) {
      this.scanForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = null;

    const request: ScanRequest = { url: this.scanForm.value.url! };

    this.scanService.scan(request, this.auth.getAuthHeaders()).subscribe({
      next: (result) => {
        this.loading = false;
        this.cdr.markForCheck();
        this.router.navigate(['/scan/result'], { state: { result } });
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.error || 'Scan failed. Please try again.';
        this.cdr.markForCheck();
      },
    });
  }
}
