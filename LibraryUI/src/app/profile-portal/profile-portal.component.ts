import { Component } from '@angular/core';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-profile-portal',
  template: `
    <div class="container mt-5" *ngIf="authService.currentUser$ | async as user">
      <div class="row justify-content-center">
        <div class="col-md-8 text-center">
          <div class="card shadow-lg p-5 border-0 bg-light">
            <h1 class="display-3 text-success fw-bold">Welcome, {{ user.name }}</h1>
            <hr class="my-4 mx-auto w-25">
            
            <div *ngIf="user.department || user.phoneNumber" class="mt-4 mb-4">
              <div class="row justify-content-center">
                <div class="col-md-6 text-start bg-white p-4 rounded shadow-sm">
                  <p class="mb-2"><strong><i class="bi bi-building me-2"></i>Department:</strong> {{ user.department || 'N/A' }}</p>
                  <p class="mb-0"><strong><i class="bi bi-telephone me-2"></i>Mobile Number:</strong> {{ user.phoneNumber || 'N/A' }}</p>
                </div>
              </div>
            </div>

            <p class="lead fs-4 text-secondary">We're glad to have you back! Your account is active and you are now logged in to the portal.</p>
            <div class="mt-4">
               <i class="bi bi-person-check-fill text-success" style="font-size: 4rem;"></i>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ProfilePortalComponent {
  constructor(public authService: AuthService) {}
}