import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // No zone.js in this app: without this, async callbacks never trigger change detection
    // and every data-driven page stays on its loading state.
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withXhr()),
  ],
};
