import { Routes } from '@angular/router';
import { MarketingComponent } from './marketing/marketing.ts';
import { AuthService } from './shared/services/auth.service.ts';
import { inject } from '@angular/core';
import { Router, RouterStateSnapshot, ActivatedRouteSnapshot } from '@angular/router';

const authGuard = (_route: ActivatedRouteSnapshot, state: RouterStateSnapshot) =>
  inject(AuthService).isAuthenticated() ||
  inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });

/* Only the landing page ships in the main chunk: everything past it is a route
   chunk a visitor only pays for on navigation. */
export const routes: Routes = [
  { path: '', component: MarketingComponent },
  {
    path: 'scan',
    loadComponent: () => import('./scan-form/scan-form.ts').then((m) => m.ScanFormComponent),
  },
  {
    path: 'scan/result',
    loadComponent: () => import('./report-card/report-card.ts').then((m) => m.ReportCardComponent),
  },
  { path: 'login', loadComponent: () => import('./login/login.ts').then((m) => m.LoginComponent) },
  {
    path: 'register',
    loadComponent: () => import('./register/register.ts').then((m) => m.RegisterComponent),
  },
  {
    path: 'history',
    loadComponent: () => import('./history/history.ts').then((m) => m.HistoryComponent),
    canActivate: [authGuard],
  },
  {
    path: 'history/:id',
    loadComponent: () => import('./report-card/report-card.ts').then((m) => m.ReportCardComponent),
    canActivate: [authGuard],
  },
  {
    path: 'compare',
    loadComponent: () => import('./compare/compare.ts').then((m) => m.CompareComponent),
    canActivate: [authGuard],
  },
  {
    path: 'compare/:id1/:id2',
    loadComponent: () => import('./compare/compare.ts').then((m) => m.CompareComponent),
    canActivate: [authGuard],
  },
  {
    path: 'schedule',
    loadComponent: () => import('./schedule/schedule.ts').then((m) => m.ScheduleComponent),
    canActivate: [authGuard],
  },
  {
    path: 'share/:token',
    loadComponent: () => import('./share/share.ts').then((m) => m.ShareComponent),
  },
  { path: '**', redirectTo: '' },
];
