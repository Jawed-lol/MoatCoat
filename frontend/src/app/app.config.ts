import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import {
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
  withXhr,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './shared/services/auth.service';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // No zone.js in this app: without this, async callbacks never trigger change detection
    // and every data-driven page stays on its loading state.
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(
      withXhr(),
      // A rejected token means the session is over: log out instead of leaving every page on a 401.
      withInterceptors([
        (req, next) => {
          const auth = inject(AuthService);
          return next(req).pipe(
            catchError((err: unknown) => {
              if (
                err instanceof HttpErrorResponse &&
                err.status === 401 &&
                auth.isAuthenticated()
              ) {
                auth.logout();
              }
              return throwError(() => err);
            }),
          );
        },
      ]),
    ),
  ],
};
