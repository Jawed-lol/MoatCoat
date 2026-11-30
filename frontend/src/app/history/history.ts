import { Component, inject, OnInit, OnDestroy, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../shared/services/api.service';
import { Chart, registerables } from 'chart.js';
import { stampClass } from '../shared/grade-stamp.ts';

Chart.register(...registerables);

interface HistoryItem {
  _id: string;
  url: string;
  scannedAt: string;
  grade: string;
  score: number;
  maxScore: number;
}

interface PaginatedHistory {
  scans: HistoryItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ChartDataPoint {
  date: string;
  score: number;
  grade: string;
}

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './history.html',
  styleUrl: './history.scss',
})
export class HistoryComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  readonly stampClass = stampClass;

  // Chart.js holds a canvas reference and its own listeners; without this, every
  // return to the route mounts a second live chart on a fresh canvas.
  ngOnDestroy(): void {
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }
  }

  @ViewChild('chartCanvas') chartCanvas!: ElementRef<HTMLCanvasElement>;

  history: HistoryItem[] = [];
  loading = true;
  error: string | null = null;
  page = 1;
  totalPages = 0;
  total = 0;
  chart: Chart | null = null;
  chartData: ChartDataPoint[] = [];
  selectedUrl = '';
  showChart = false;

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    this.loading = true;
    this.error = null;

    this.api.getHistory(this.page, 20).subscribe({
      next: (data: PaginatedHistory) => {
        this.history = data.scans;
        this.totalPages = data.totalPages;
        this.total = data.total;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.error = err.error?.error || 'Failed to load history';
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  loadChartData(url: string): void {
    this.selectedUrl = url;
    this.showChart = true;

    this.api.getChartData(url).subscribe({
      next: (data: ChartDataPoint[]) => {
        this.chartData = data;
        setTimeout(() => this.initChart(), 0);
      },
      error: (err) => {
        this.error = err.error?.error || 'Failed to load chart data';
        this.showChart = false;
        this.cdr.markForCheck();
      },
    });
  }

  initChart(): void {
    if (!this.chartCanvas) return;

    if (this.chart) {
      this.chart.destroy();
    }

    const ctx = this.chartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: this.chartData.map((d) =>
          new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        ),
        datasets: [
          {
            label: 'Score',
            data: this.chartData.map((d) => d.score),
            borderColor: '#221f1a',
            backgroundColor: 'rgba(34, 31, 26, 0.08)',
            borderWidth: 2,
            fill: true,
            tension: 0,
            pointRadius: 3,
            pointHoverRadius: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          intersect: false,
          mode: 'index',
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#221f1a',
            titleColor: '#f4f0e6',
            bodyColor: '#f4f0e6',
            padding: 12,
            cornerRadius: 2,
            callbacks: {
              label: (context) => `Score: ${context.raw} / 100`,
              // The grade comes from the server per point; the client never
              // derives a band, or constants.ts stops being the single source.
              afterLabel: (context) => {
                const point = this.chartData[context.dataIndex];
                return point?.grade ? `Grade: ${point.grade}` : '';
              },
            },
          },
        },
        scales: {
          y: {
            min: 0,
            max: 100,
            grid: { color: 'rgba(34,31,26,0.08)' },
            ticks: { stepSize: 10 },
            title: { display: true, text: 'Score (0-100)', color: '#6f6759' },
          },
          x: {
            grid: { display: false },
            ticks: { color: '#6f6759' },
          },
        },
      },
    });
  }

  closeChart(): void {
    this.showChart = false;
    this.selectedUrl = '';
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }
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

  /** Up to two rows picked for the comparison sheet. */
  picked: HistoryItem[] = [];

  togglePick(scan: HistoryItem): void {
    this.picked = this.picked.includes(scan)
      ? this.picked.filter((s) => s !== scan)
      : [...this.picked, scan].slice(-2);
  }

  comparePicked(): void {
    // Earlier inspection first, so the difference reads as "what changed since".
    const [a, b] = [...this.picked].sort((x, y) => x.scannedAt.localeCompare(y.scannedAt));
    if (a && b) this.router.navigate(['/compare', a._id, b._id]);
  }

  prevPage(): void {
    if (this.page > 1) {
      this.page--;
      this.loadHistory();
    }
  }

  nextPage(): void {
    if (this.page < this.totalPages) {
      this.page++;
      this.loadHistory();
    }
  }

  // More than one page of the register: keep the comparison out of the
  // template, where a bare `>` reads as unescaped HTML.
  get hasMultiplePages(): boolean {
    return this.totalPages > 1;
  }

  newScan(): void {
    this.router.navigate(['/']);
  }
}
