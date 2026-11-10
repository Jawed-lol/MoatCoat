import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterModule } from '@angular/router';
import { AuthService } from './shared/services/auth.service';

@Component({
  // RouterModule carries the routerLink / routerLinkActive directives used by the
  // masthead and colophon; without it those attributes are inert DOM attributes
  // and every shell anchor ships with no href and no link role.
  imports: [RouterOutlet, RouterModule],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected auth = inject(AuthService);

  protected onLogout(): void {
    this.auth.logout();
  }
}
