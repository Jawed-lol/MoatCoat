import { Routes } from '@angular/router';
import { ScanFormComponent } from './scan-form/scan-form.ts';
import { ReportCardComponent } from './report-card/report-card.ts';
import { LoginComponent } from './login/login.ts';
import { RegisterComponent } from './register/register.ts';
import { HistoryComponent } from './history/history.ts';
import { MarketingComponent } from './marketing/marketing.ts';
import { CompareComponent } from './compare/compare.ts';
import { ScheduleComponent } from './schedule/schedule.ts';
import { ShareComponent } from './share/share.ts';
import { AuthService } from './shared/services/auth.service.ts';
import { inject } from '@angular/core';
import { Router } from '@angular/router';

const authGuard = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) {
    router.navigate(['/login']);
    return false;
  }
  return true;
};

export const routes: Routes = [
  { path: '', component: MarketingComponent },
  { path: 'scan', component: ScanFormComponent },
  { path: 'scan/result', component: ReportCardComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'history', component: HistoryComponent, canActivate: [authGuard] },
  { path: 'history/:id', component: ReportCardComponent, canActivate: [authGuard] },
  { path: 'compare', component: CompareComponent, canActivate: [authGuard] },
  { path: 'compare/:id1/:id2', component: CompareComponent, canActivate: [authGuard] },
  { path: 'schedule', component: ScheduleComponent, canActivate: [authGuard] },
  { path: 'share/:token', component: ShareComponent },
  { path: '**', redirectTo: '' },
];
