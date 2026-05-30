import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../services/auth.guard';

import { StudentListComponent } from './student-list/student-list.component';
import { StudentFormComponent } from './student-form/student-form.component';

const routes: Routes = [
  { path: 'students', component: StudentListComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } },
  { path: 'students/add', component: StudentFormComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } },
  { path: 'students/edit/:id', component: StudentFormComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } }
];

@NgModule({
  declarations: [
    StudentListComponent,
    StudentFormComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule.forChild(routes)
  ],
  exports: [
    StudentListComponent,
    StudentFormComponent
  ]
})
export class StudentModule { }
