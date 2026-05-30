import { Injectable } from '@angular/core';
import { Router, CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private router: Router, private authService: AuthService) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot) {
    const user = localStorage.getItem('currentUser');
    if (user) {
      const parsedUser = JSON.parse(user);
      
      // Check if route has restricted roles
      if (route.data['roles'] && route.data['roles'].indexOf(parsedUser.role) === -1) {
        // Role not authorized, redirect based on role
        if (parsedUser.role === 'Admin') {
            this.router.navigate(['/dashboard']);
        } else {
            this.router.navigate(['/profile-portal']);
        }
        return false;
      }
      return true;
    }

    // Not logged in, redirect to login page
    this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
    return false;
  }
}