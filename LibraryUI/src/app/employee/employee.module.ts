import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../services/auth.guard';

import { EmployeeListComponent } from './employee-list/employee-list.component';
import { EmployeeFormComponent } from './employee-form/employee-form.component';

const routes: Routes = [
  { path: 'employees', component: EmployeeListComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } },
  { path: 'employees/add', component: EmployeeFormComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } },
  { path: 'employees/edit/:id', component: EmployeeFormComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } }
];

@NgModule({
  declarations: [
    EmployeeListComponent,
    EmployeeFormComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule.forChild(routes)
  ],
  exports: [
    EmployeeListComponent,
    EmployeeFormComponent
  ]
})
export class EmployeeModule { }
