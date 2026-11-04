import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ScanService } from '../shared/services/scan.service.ts';
import { AuthService } from '../shared/services/auth.service.ts';
import { ScanRequest } from '../shared/models/scan-result.ts';

@Component({
  selector: 'app-scan-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './scan-form.html',
  styleUrl: './scan-form.scss',
})
export class ScanFormComponent {
  private fb = inject(FormBuilder);
  private scanService = inject(ScanService);
  private auth = inject(AuthService);
  private router = inject(Router);

  scanForm = this.fb.nonNullable.group({
    url: ['', [Validators.required, Validators.pattern('^https?://[^\\s/$.?#].[^\\s]*$')]],
  });
  loading = false;
  error: string | null = null;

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
        this.scanService.setLastResult(result);
        this.router.navigate(['/scan/result'], { state: { result } });
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.error || 'Scan failed. Please try again.';
      },
    });
  }
}
