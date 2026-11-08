import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ScanResult, ScanRequest } from '../../shared/models/scan-result.ts';

@Injectable({
  providedIn: 'root',
})
export class ScanService {
  private apiUrl = '/api/scan';

  constructor(private http: HttpClient) {}

  scan(request: ScanRequest, extraHeaders: Record<string, string> = {}): Observable<ScanResult> {
    const headers = new HttpHeaders(extraHeaders);
    return this.http.post<ScanResult>(this.apiUrl, request, { headers });
  }
}
