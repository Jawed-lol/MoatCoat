import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { ScanResult, ScanRequest } from '../../shared/models/scan-result.ts';

const LAST_RESULT_KEY = 'moatcat_last_scan_result';

@Injectable({
  providedIn: 'root',
})
export class ScanService {
  private apiUrl = '/api/scan';
  private lastResultSubject = new BehaviorSubject<ScanResult | null>(null);
  lastResult$ = this.lastResultSubject.asObservable();

  constructor(private http: HttpClient) {
    // Restore last result from localStorage on service initialization
    this.restoreFromStorage();
  }

  private restoreFromStorage(): void {
    try {
      const stored = localStorage.getItem(LAST_RESULT_KEY);
      if (stored) {
        const result = JSON.parse(stored) as ScanResult;
        this.lastResultSubject.next(result);
      }
    } catch {
      // Ignore parse errors
    }
  }

  private saveToStorage(result: ScanResult): void {
    try {
      localStorage.setItem(LAST_RESULT_KEY, JSON.stringify(result));
    } catch {
      // Ignore storage errors
    }
  }

  private clearStorage(): void {
    try {
      localStorage.removeItem(LAST_RESULT_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  scan(request: ScanRequest, extraHeaders: Record<string, string> = {}): Observable<ScanResult> {
    const headers = new HttpHeaders(extraHeaders);
    return this.http.post<ScanResult>(this.apiUrl, request, { headers });
  }

  setLastResult(result: ScanResult): void {
    this.lastResultSubject.next(result);
    this.saveToStorage(result);
  }

  getLastResult(): ScanResult | null {
    return this.lastResultSubject.value;
  }

  clearLastResult(): void {
    this.lastResultSubject.next(null);
    this.clearStorage();
  }
}
