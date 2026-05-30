import { Component } from '@angular/core';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html'
})
export class AppComponent {
  title = 'LibraryUI';

  constructor(public authService: AuthService) {}

  onLogout() {
    this.authService.logout();
  }
}