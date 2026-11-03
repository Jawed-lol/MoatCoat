import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service.ts';
import {
  ScanResult,
  ScanRequest,
  CompareResult,
  ShareResponse,
  ScheduledScan,
  ScheduleRequest,
} from '../models/scan-result.ts';

interface ScheduleUpdate {
  frequency?: 'daily' | 'weekly' | 'monthly';
  isActive?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private getHeaders(): HttpHeaders {
    const authHeaders = this.auth.getAuthHeaders();
    return new HttpHeaders(authHeaders);
  }

  // Scan
  scan(request: ScanRequest): Observable<ScanResult> {
    return this.http.post<ScanResult>('/api/scan', request, { headers: this.getHeaders() });
  }

  // History
  getHistory(
    page = 1,
    limit = 20,
  ): Observable<{
    scans: Array<{
      _id: string;
      url: string;
      scannedAt: string;
      grade: string;
      score: number;
      maxScore: number;
    }>;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.http.get<{
      scans: Array<{
        _id: string;
        url: string;
        scannedAt: string;
        grade: string;
        score: number;
        maxScore: number;
      }>;
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/api/history?page=${page}&limit=${limit}`, { headers: this.getHeaders() });
  }

  getScanById(id: string): Observable<ScanResult> {
    return this.http.get<ScanResult>(`/api/history/${id}`, { headers: this.getHeaders() });
  }

  getChartData(url: string): Observable<Array<{ date: string; score: number }>> {
    return this.http.get<Array<{ date: string; score: number }>>(
      `/api/history/chart/${encodeURIComponent(url)}`,
      { headers: this.getHeaders() },
    );
  }

  // Compare
  compare(scanId1: string, scanId2: string): Observable<CompareResult> {
    return this.http.get<CompareResult>(`/api/compare?scanId1=${scanId1}&scanId2=${scanId2}`, {
      headers: this.getHeaders(),
    });
  }

  // Share
  shareScan(id: string): Observable<ShareResponse> {
    return this.http.post<ShareResponse>(
      `/api/scans/${id}/share`,
      {},
      { headers: this.getHeaders() },
    );
  }

  revokeShare(id: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`/api/scans/${id}/share`, {
      headers: this.getHeaders(),
    });
  }

  getSharedScan(token: string): Observable<ScanResult> {
    return this.http.get<ScanResult>(`/api/share/${token}`);
  }

  // Schedules
  getSchedules(
    page = 1,
    limit = 20,
  ): Observable<{
    schedules: ScheduledScan[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.http.get<{
      schedules: ScheduledScan[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/api/schedules?page=${page}&limit=${limit}`, { headers: this.getHeaders() });
  }

  createSchedule(data: ScheduleRequest): Observable<ScheduledScan> {
    return this.http.post<ScheduledScan>('/api/schedules', data, { headers: this.getHeaders() });
  }

  getSchedule(id: string): Observable<ScheduledScan> {
    return this.http.get<ScheduledScan>(`/api/schedules/${id}`, { headers: this.getHeaders() });
  }

  updateSchedule(id: string, data: ScheduleUpdate): Observable<ScheduledScan> {
    return this.http.patch<ScheduledScan>(`/api/schedules/${id}`, data, {
      headers: this.getHeaders(),
    });
  }

  deleteSchedule(id: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`/api/schedules/${id}`, {
      headers: this.getHeaders(),
    });
  }
}
