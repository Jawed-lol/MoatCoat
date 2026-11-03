import { Component, inject, OnInit, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../shared/services/auth.service';
import { Chart, registerables } from 'chart.js';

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
}

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './history.html',
  styleUrl: './history.scss',
})
export class HistoryComponent implements OnInit, AfterViewInit {
  private auth = inject(AuthService);
  private router = inject(Router);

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

  ngAfterViewInit(): void {
    // Chart will be initialized when showChart becomes true
  }

  loadHistory(): void {
    this.loading = true;
    this.error = null;

    fetch(`/api/history?page=${this.page}&limit=20`, {
      headers: this.auth.getAuthHeaders(),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load history');
        return res.json();
      })
      .then((data: PaginatedHistory) => {
        this.history = data.scans;
        this.totalPages = data.totalPages;
        this.total = data.total;
        this.loading = false;
      })
      .catch((err) => {
        this.error = err.message;
        this.loading = false;
      });
  }

  loadChartData(url: string): void {
    this.selectedUrl = url;
    this.showChart = true;

    // Fetch chart data from API
    fetch(`/api/history/chart/${encodeURIComponent(url)}`, {
      headers: this.auth.getAuthHeaders(),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load chart data');
        return res.json();
      })
      .then((data: ChartDataPoint[]) => {
        this.chartData = data;
        // Initialize chart after view updates
        setTimeout(() => this.initChart(), 0);
      })
      .catch((err) => {
        this.error = err.message;
        this.showChart = false;
      });
  }

  initChart(): void {
    if (!this.chartCanvas) return;

    // Destroy existing chart
    if (this.chart) {
      this.chart.destroy();
    }

    const ctx = this.chartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    // Grade band colors
    const gradeBands = [
      { min: 97, max: 100, color: 'rgba(16, 185, 129, 0.1)', label: 'A+' },
      { min: 93, max: 96, color: 'rgba(16, 185, 129, 0.1)', label: 'A' },
      { min: 90, max: 92, color: 'rgba(16, 185, 129, 0.1)', label: 'A-' },
      { min: 87, max: 89, color: 'rgba(59, 130, 246, 0.1)', label: 'B+' },
      { min: 83, max: 86, color: 'rgba(59, 130, 246, 0.1)', label: 'B' },
      { min: 80, max: 82, color: 'rgba(59, 130, 246, 0.1)', label: 'B-' },
      { min: 77, max: 79, color: 'rgba(245, 158, 11, 0.1)', label: 'C+' },
      { min: 73, max: 76, color: 'rgba(245, 158, 11, 0.1)', label: 'C' },
      { min: 70, max: 72, color: 'rgba(245, 158, 11, 0.1)', label: 'C-' },
      { min: 67, max: 69, color: 'rgba(249, 115, 22, 0.1)', label: 'D+' },
      { min: 63, max: 66, color: 'rgba(249, 115, 22, 0.1)', label: 'D' },
      { min: 60, max: 62, color: 'rgba(249, 115, 22, 0.1)', label: 'D-' },
      { min: 0, max: 59, color: 'rgba(239, 68, 68, 0.1)', label: 'F' },
    ];

    const annotations: any = {};
    gradeBands.forEach((band, i) => {
      annotations[`gradeBand${i}`] = {
        type: 'box',
        yMin: band.min,
        yMax: band.max,
        backgroundColor: band.color,
        borderWidth: 0,
      };
    });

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
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79, 70, 229, 0.1)',
            borderWidth: 2,
            fill: true,
            tension: 0.3,
            pointRadius: 4,
            pointHoverRadius: 6,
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
            backgroundColor: '#1a1a2e',
            titleColor: '#fff',
            bodyColor: '#fff',
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: (context) => `Score: ${context.raw} / 100`,
              afterLabel: (context) => {
                const score = context.raw as number;
                if (score >= 97) return 'Grade: A+';
                if (score >= 93) return 'Grade: A';
                if (score >= 90) return 'Grade: A-';
                if (score >= 87) return 'Grade: B+';
                if (score >= 83) return 'Grade: B';
                if (score >= 80) return 'Grade: B-';
                if (score >= 77) return 'Grade: C+';
                if (score >= 73) return 'Grade: C';
                if (score >= 70) return 'Grade: C-';
                if (score >= 67) return 'Grade: D+';
                if (score >= 63) return 'Grade: D';
                if (score >= 60) return 'Grade: D-';
                return 'Grade: F';
              },
            },
          },
        },
        scales: {
          y: {
            min: 0,
            max: 100,
            grid: { color: 'rgba(0,0,0,0.05)' },
            ticks: { stepSize: 10 },
            title: { display: true, text: 'Score (0-100)', color: '#6b6b8a' },
          },
          x: {
            grid: { display: false },
            ticks: { color: '#6b6b8a' },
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

  getGradeClass(grade: string): string {
    const firstChar = grade[0];
    if (firstChar === 'A') return 'grade-a';
    if (firstChar === 'B') return 'grade-b';
    if (firstChar === 'C') return 'grade-c';
    if (firstChar === 'D') return 'grade-d';
    return 'grade-f';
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

  viewScan(id: string): void {
    this.router.navigate(['/history', id]);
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

  newScan(): void {
    this.router.navigate(['/']);
  }

  logout(): void {
    this.auth.logout();
  }
}
