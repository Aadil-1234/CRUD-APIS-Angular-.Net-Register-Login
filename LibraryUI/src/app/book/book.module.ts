import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../services/auth.guard';
import { BookListComponent } from './book-list/book-list.component';
import { BookFormComponent } from './book-form/book-form.component';

const routes: Routes = [
  { path: 'books', component: BookListComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } },
  { path: 'books/add', component: BookFormComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } },
  { path: 'books/edit/:id', component: BookFormComponent, canActivate: [AuthGuard], data: { roles: ['Admin'] } }
];

@NgModule({
  declarations: [
    BookListComponent,
    BookFormComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule.forChild(routes)
  ],
  exports: [
    BookListComponent,
    BookFormComponent
  ]
})
export class BookModule { }
