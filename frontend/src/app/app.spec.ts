import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Component } from '@angular/core';
import { App } from './app';
import { AuthService } from './shared/services/auth.service';

// Stand-in for the real login route, so the shell's Log out navigation
// (router.navigate(['/login'])) resolves during the logout test.
@Component({ template: '' })
class LoginStub {}

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([{ path: 'login', component: LoginStub }])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the router outlet', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });

  // The masthead CTA follows AuthService's signal: a fresh login must flip
  // "Log in" to "Log out" in the same shell, with no reload.
  it('shows Log in when there is no session', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('a[routerLink="/login"]')?.textContent?.trim()).toBe('Log in');
    expect(el.querySelector('button.btn')?.textContent?.trim()).not.toBe('Log out');
  });

  it('flips the CTA to Log out when the auth signal updates, without a reload', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('a[routerLink="/login"]')?.textContent?.trim()).toBe('Log in');

    // What login()'s tap() does to state once the backend answers.
    const auth = TestBed.inject(AuthService) as unknown as {
      state: { set: (s: unknown) => void };
    };
    auth.state.set({ user: null, token: 'token', isAuthenticated: true });
    fixture.detectChanges();

    expect(el.querySelector('a[routerLink="/login"]')).toBeNull();
    expect(el.querySelector('button.btn')?.textContent?.trim()).toBe('Log out');
  });

  it('restores the logged-out CTA on logout', () => {
    localStorage.setItem('moatcoat_token', jwtExpiringIn(3600));
    localStorage.setItem('moatcoat_user', '{}');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('button.btn')?.textContent?.trim()).toBe('Log out');

    (el.querySelector('button.btn') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('a[routerLink="/login"]')?.textContent?.trim()).toBe('Log in');
  });

  it('drops a stored session whose token has expired', () => {
    localStorage.setItem('moatcoat_token', jwtExpiringIn(-60));
    localStorage.setItem('moatcoat_user', '{}');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('a[routerLink="/login"]')?.textContent?.trim()).toBe('Log in');
    expect(localStorage.getItem('moatcoat_token')).toBeNull();
  });
});

/** A JWT-shaped token: only the payload's exp is read client-side. */
function jwtExpiringIn(seconds: number): string {
  const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds }));
  return `header.${payload}.signature`;
}
