import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { BookService } from '../../book.service';
import { Book } from '../../models/book.model';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs/operators';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-book-list',
  templateUrl: './book-list.component.html',
  styleUrls: ['./book-list.component.css']
})
export class BookListComponent implements OnInit, OnDestroy {
  protected readonly Math = Math;
  books: Book[] = [];

  // Pagination & Search state
  searchTerm: string = '';
  sortBy: string = '';
  currentPage: number = 1;
  pageSize: number = 10;
  totalCount: number = 0;
  totalPages: number = 0;
  isLoading: boolean = false;
  jumpPage: number | null = null;

  // Bulk Selection States
  isAllSelected: boolean = false;
  selectedCount: number = 0;

  private searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;

  constructor(private bookService: BookService, private router: Router) { }

  ngOnInit(): void {
    this.loadBooks();

    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(term => {
      this.searchTerm = term;
      this.currentPage = 1;
      this.loadBooks();
    });
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
  }

  loadBooks(): void {
    this.isLoading = true;
    this.bookService.getBooks(this.searchTerm, this.sortBy, this.currentPage, this.pageSize)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: (data) => {
          // Initialize every book row with isSelected = false when data loads
          this.books = (data.items || []).map((book: Book) => ({ ...book, isSelected: false }));
          this.totalCount = data.totalCount || 0;
          this.totalPages = data.totalPages || 0;
          this.currentPage = data.currentPage || 1;
          this.jumpPage = this.currentPage;
          
          // Reset selection numbers on fresh page load
          this.isAllSelected = false;
          this.updateSelectedCount();
        },
        error: (err) => console.error('Error loading books', err)
      });
  }

  // --- Bulk Checkbox Logic ---

  // Called when clicking the header checkbox (Select All)
  checkAllRows(): void {
    this.books.forEach(book => book.isSelected = this.isAllSelected);
    this.updateSelectedCount();
  }

  // Called when clicking an individual row checkbox
  checkRow(): void {
    // If every row is checked, turn on the master header checkbox automatically
    this.isAllSelected = this.books.every(book => book.isSelected);
    this.updateSelectedCount();
  }

  // Counts how many entries are checked on the current view page
  updateSelectedCount(): void {
    this.selectedCount = this.books.filter(book => book.isSelected).length;
  }

  // Bulk Delete Action
 deleteSelectedBooks(): void {
  const selectedIds = this.books
    .filter(book => book.isSelected)
    .map(book => book.id || (book as any).Id || (book as any).id)
    .filter(id => id !== undefined && id !== null);

  if (selectedIds.length === 0) {
    Swal.fire({
      icon: 'warning',
      title: 'No Selection Found',
      text: 'Please select at least one book to delete.',
      confirmButtonColor: '#0d6efd'
    });
    return;
  }

  // Modern SweetAlert2 UI confirmation layout window
  Swal.fire({
    title: 'Are you sure?',
    text: `You are about to PERMANENTLY erase ${this.selectedCount} selected book(s) from the PostgreSQL database!`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#dc3545', // BootStrap Danger Red
    cancelButtonColor: '#6c757d',  // BootStrap Secondary Gray
    confirmButtonText: 'Yes, delete permanently!',
    cancelButtonText: 'Cancel',
    reverseButtons: true
  }).then((result) => {
    // Executes only if user clicks the confirmed red button action
    if (result.isConfirmed) {
      this.bookService.deleteBulkBooks(selectedIds).subscribe({
        next: (response: any) => {
          Swal.fire({
            title: 'Deleted!',
            text: response?.message || 'The records have been wiped clean.',
            icon: 'success',
            confirmButtonColor: '#198754', // BootStrap Success Green
            timer: 3000 // Automatically clean closes modal after 3 seconds
          });
          this.loadBooks();
        },
        error: (err) => {
          console.error('Database deletion failed', err);
          Swal.fire({
            icon: 'error',
            title: 'Database Execution Wipe Failed',
            text: 'Could not complete operations. Check IDE terminal console.',
            confirmButtonColor: '#dc3545'
          });
        }
      });
    }
  });
  }

  // --- End of Bulk Checkbox Logic ---

  onSearch(): void {
    this.searchSubject.next(this.searchTerm);
  }

  onSortChange(): void {
    this.currentPage = 1;
    this.loadBooks();
  }

  toggleSort(column: 'title' | 'author'): void {
    if (column === 'title') {
      this.sortBy = this.sortBy === 'title-az' ? 'title-za' : 'title-az';
    } else if (column === 'author') {
      this.sortBy = this.sortBy === 'author-az' ? 'author-za' : 'author-az';
    }
    this.onSortChange();
  }

  onPageChange(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
      this.currentPage = page;
      this.loadBooks();
    }
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
    this.loadBooks();
  }

  onJumpPage(): void {
    if (this.jumpPage && this.jumpPage >= 1 && this.jumpPage <= this.totalPages) {
      this.onPageChange(this.jumpPage);
    } else {
      this.jumpPage = this.currentPage;
    }
  }

  get visiblePages(): number[] {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, this.currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(this.totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

  deleteBook(id: number): void {
    if (confirm('Are you sure you want to delete this book?')) {
      this.bookService.deleteBook(id).subscribe(() => {
        this.loadBooks();
      });
    }
  }

  editBook(id: number | undefined): void {
    if (id !== undefined) {
      this.router.navigate(['/books/edit', id]);
    }
  }
}