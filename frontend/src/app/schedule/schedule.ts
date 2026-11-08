import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AuthService } from '../shared/services/auth.service.ts';
import { ApiService } from '../shared/services/api.service.ts';
import { ScheduledScan } from '../shared/models/scan-result.ts';

@Component({
  selector: 'app-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './schedule.html',
  styleUrl: './schedule.scss',
})
export class ScheduleComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private api = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);

  schedules: ScheduledScan[] = [];
  loading = false;
  error: string | null = null;
  showCreateForm = false;
  editingSchedule: ScheduledScan | null = null;

  createForm = this.fb.nonNullable.group({
    url: ['', [Validators.required, Validators.pattern('^https?://.+')]],
    frequency: ['daily' as 'daily' | 'weekly' | 'monthly', Validators.required],
  });

  editForm = this.fb.nonNullable.group({
    frequency: ['daily' as 'daily' | 'weekly' | 'monthly', Validators.required],
    isActive: [true],
  });

  ngOnInit(): void {
    this.loadSchedules();
  }

  loadSchedules(): void {
    this.loading = true;
    this.error = null;

    this.api.getSchedules().subscribe({
      next: (data) => {
        this.schedules = data.schedules;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.error = err.error?.error || 'Failed to load schedules';
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  onCreate(): void {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = null;

    const { url, frequency } = this.createForm.getRawValue();

    this.api.createSchedule({ url, frequency }).subscribe({
      next: () => {
        this.createForm.reset({ url: '', frequency: 'daily' });
        this.showCreateForm = false;
        this.loadSchedules();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.error = err.error?.error || 'Failed to create schedule';
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  startEdit(schedule: ScheduledScan): void {
    this.editingSchedule = schedule;
    this.editForm.patchValue({
      frequency: schedule.frequency,
      isActive: schedule.isActive,
    });
  }

  cancelEdit(): void {
    this.editingSchedule = null;
    this.editForm.reset({ frequency: 'daily', isActive: true });
  }

  saveEdit(): void {
    if (!this.editingSchedule || this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = null;

    const { frequency, isActive } = this.editForm.getRawValue();

    this.api.updateSchedule(this.editingSchedule._id, { frequency, isActive }).subscribe({
      next: () => {
        this.editingSchedule = null;
        this.editForm.reset({ frequency: 'daily', isActive: true });
        this.loadSchedules();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.error = err.error?.error || 'Failed to update schedule';
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  deleteSchedule(id: string): void {
    if (!confirm('Are you sure you want to delete this schedule?')) {
      return;
    }

    this.loading = true;
    this.error = null;

    this.api.deleteSchedule(id).subscribe({
      next: () => {
        this.loadSchedules();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.error = err.error?.error || 'Failed to delete schedule';
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  getFrequencyLabel(freq: string): string {
    const labels: Record<string, string> = {
      daily: 'Daily',
      weekly: 'Weekly',
      monthly: 'Monthly',
    };
    return labels[freq] || freq;
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  logout(): void {
    this.auth.logout();
  }
}
