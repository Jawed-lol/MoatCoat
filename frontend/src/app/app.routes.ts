import { Routes } from '@angular/router';
import { ScanFormComponent } from './scan-form/scan-form';
import { ReportCardComponent } from './report-card/report-card';
import { LoginComponent } from './login/login';
import { RegisterComponent } from './register/register';
import { HistoryComponent } from './history/history';
import { MarketingComponent } from './marketing/marketing';
import { AuthService } from './shared/services/auth.service';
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
  { path: '**', redirectTo: '' },
];
