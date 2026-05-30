import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html'
})
export class LoginComponent {
  credentials = { username: '', password: '' };
  error = '';

  constructor(private authService: AuthService, private router: Router) {
    if (this.authService.isLoggedIn) {
        this.redirectUser();
    }
  }

  onSubmit() {
    this.authService.login(this.credentials).subscribe({
      next: (user) => {
        this.redirectUser();
      },
      error: (err) => {
        this.error = 'Invalid credentials. Please try again.';
      }
    });
  }

  private redirectUser() {
    if (this.authService.hasRole('Admin')) {
        this.router.navigate(['/dashboard']);
    } else {
        this.router.navigate(['/profile-portal']);
    }
  }
}