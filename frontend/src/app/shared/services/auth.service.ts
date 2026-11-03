import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { UserResponse, AuthTokens } from '../../shared/models/scan-result.ts';

interface AuthState {
  user: UserResponse | null;
  token: string | null;
  isAuthenticated: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private state = signal<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
  });

  user = computed(() => this.state().user);
  token = computed(() => this.state().token);
  isAuthenticated = computed(() => this.state().isAuthenticated);

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    const token = localStorage.getItem('moatcat_token');
    const userStr = localStorage.getItem('moatcat_user');
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as UserResponse;
        this.state.set({ user, token, isAuthenticated: true });
      } catch {
        this.clearStorage();
      }
    }
  }

  private saveToStorage(user: UserResponse, token: string): void {
    localStorage.setItem('moatcat_token', token);
    localStorage.setItem('moatcat_user', JSON.stringify(user));
  }

  private clearStorage(): void {
    localStorage.removeItem('moatcat_token');
    localStorage.removeItem('moatcat_user');
  }

  register(email: string, password: string): Observable<{ user: UserResponse } & AuthTokens> {
    return this.http
      .post<{ user: UserResponse } & AuthTokens>('/api/auth/register', { email, password })
      .pipe(
        tap((res) => {
          this.saveToStorage(res.user, res.accessToken);
          this.state.set({ user: res.user, token: res.accessToken, isAuthenticated: true });
        }),
        catchError((err) => throwError(() => err.error?.error || 'Registration failed')),
      );
  }

  login(email: string, password: string): Observable<{ user: UserResponse } & AuthTokens> {
    return this.http
      .post<{ user: UserResponse } & AuthTokens>('/api/auth/login', { email, password })
      .pipe(
        tap((res) => {
          this.saveToStorage(res.user, res.accessToken);
          this.state.set({ user: res.user, token: res.accessToken, isAuthenticated: true });
        }),
        catchError((err) => throwError(() => err.error?.error || 'Login failed')),
      );
  }

  logout(): void {
    this.clearStorage();
    this.state.set({ user: null, token: null, isAuthenticated: false });
    this.router.navigate(['/login']);
  }

  getAuthHeaders(): { Authorization: string } | Record<string, never> {
    const token = this.state().token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}
