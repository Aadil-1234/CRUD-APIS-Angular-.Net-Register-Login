import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../services/auth.guard';

import { ClientListComponent } from './client-list/client-list.component';
import { ClientFormComponent } from './client-form/client-form.component';

const routes: Routes = [
  { path: 'clients', component: ClientListComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } },
  { path: 'clients/add', component: ClientFormComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } },
  { path: 'clients/edit/:id', component: ClientFormComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } }
];

@NgModule({
  declarations: [
    ClientListComponent,
    ClientFormComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule.forChild(routes)
  ],
  exports: [
    ClientListComponent,
    ClientFormComponent
  ]
})
export class ClientModule { }
