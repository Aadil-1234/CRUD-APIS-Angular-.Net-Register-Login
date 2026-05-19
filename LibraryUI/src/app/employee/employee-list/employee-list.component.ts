import { Component, OnInit, OnDestroy } from '@angular/core';
import { EmployeeService } from '../../employee.service';
import { Employee } from '../../models/employee.model';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs/operators';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-employee-list',
  templateUrl: './employee-list.component.html',
  styleUrls: ['./employee-list.component.css']
})
export class EmployeeListComponent implements OnInit, OnDestroy {
  protected readonly Math = Math;
  employees: Employee[] = [];

  // Pagination & Search state
  searchTerm: string = '';
  sortBy: string = '';
  currentPage: number = 1;
  pageSize: number = 10;
  totalCount: number = 0;
  totalPages: number = 0;
  isLoading: boolean = false;
  jumpPage: number | null = null;

  // Bulk Selection Trackers
  selectedIds: Set<number> = new Set<number>();

  private searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;

  constructor(private employeeService: EmployeeService) { }

  ngOnInit(): void {
    this.loadEmployees();

    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(term => {
      this.searchTerm = term;
      this.currentPage = 1;
      this.loadEmployees();
    });
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
  }

  loadEmployees(): void {
    this.isLoading = true;
    this.employeeService.getEmployees(this.searchTerm, this.sortBy, this.currentPage, this.pageSize)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: (data) => {
          this.employees = data.items || [];
          this.totalCount = data.totalCount || 0;
          this.totalPages = data.totalPages || 0;
          this.currentPage = data.currentPage || 1;
          this.jumpPage = this.currentPage;
          
          this.cleanSelectedIds();
        },
        error: (err) => {
          console.error('Error loading employees', err);
          Swal.fire('Error', 'Failed to fetch directory items.', 'error');
        }
      });
  }

  // --- Bulk Selection Engine ---
  toggleSelection(id: number): void {
    if (this.selectedIds.has(id)) {
      this.selectedIds.delete(id);
    } else {
      this.selectedIds.add(id);
    }
  }

  toggleAllSelections(event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    if (isChecked) {
      this.employees.forEach(emp => this.selectedIds.add(emp.id));
    } else {
      this.employees.forEach(emp => this.selectedIds.delete(emp.id));
    }
  }

  isAllSelected(): boolean {
    if (this.employees.length === 0) return false;
    return this.employees.every(emp => this.selectedIds.has(emp.id));
  }

  private cleanSelectedIds(): void {
    // Keeps bulk item persistence active across paging parameters optionally
  }

  // --- Actions ---
  onSearch(): void {
    this.searchSubject.next(this.searchTerm);
  }

  onSortChange(): void {
    this.currentPage = 1;
    this.loadEmployees();
  }

  toggleSort(column: 'name' | 'dept'): void {
    if (column === 'name') {
      this.sortBy = this.sortBy === 'name-az' ? 'name-za' : 'name-az';
    } else if (column === 'dept') {
      this.sortBy = this.sortBy === 'dept-az' ? 'dept-za' : 'dept-az';
    }
    this.onSortChange();
  }

  onPageChange(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
      this.currentPage = page;
      this.loadEmployees();
    }
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
    this.loadEmployees();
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

  // Data Migration Conversion Handler
  convertToClient(id: number, name: string): void {
    Swal.fire({
      title: 'Convert Registry Profile?',
      text: `Are you sure you want to transfer "${name}" from Employees to the Clients division?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ffc107',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, migrate transfer!',
      color: '#000'
    }).then((result) => {
      if (result.isConfirmed) {
        this.isLoading = true;
        this.employeeService.convertEmployeeToClient(id).subscribe({
          next: (res) => {
            this.selectedIds.delete(id); // Clear out selected tracker trace if present
            Swal.fire({
              icon: 'success',
              title: 'Migration Complete',
              text: res?.message || 'Profile shifted successfully.',
              timer: 2500
            });
            this.loadEmployees();
          },
          error: (err) => {
            this.isLoading = false;
            console.error(err);
            Swal.fire('Transfer Error', 'Could not convert profile record.', 'error');
          }
        });
      }
    });
  }

  // Single Delete via SweetAlert2
  deleteEmployee(id: number): void {
    Swal.fire({
      title: 'Are you sure?',
      text: 'This employee file will be permanently removed.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    }).then((result) => {
      if (result.isConfirmed) {
        this.employeeService.deleteEmployee(id).subscribe({
          next: () => {
            this.selectedIds.delete(id);
            Swal.fire('Deleted!', 'Employee file has been removed.', 'success');
            this.loadEmployees();
          },
          error: (err) => Swal.fire('Error', 'Could not complete deletion request.', 'error')
        });
      }
    });
  }

  // Bulk Delete implementation via SweetAlert2
  deleteSelectedEmployees(): void {
    const idsArray = Array.from(this.selectedIds);
    Swal.fire({
      title: 'Bulk Delete Execution',
      text: `Are you sure you want to remove ${idsArray.length} selected employees?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete selected!'
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.showLoading();
        this.employeeService.bulkDeleteEmployees(idsArray).subscribe({
          next: () => {
            this.selectedIds.clear();
            Swal.fire('Bulk Action Success', 'Selected database rows dropped cleanly.', 'success');
            this.loadEmployees();
          },
          error: (err) => Swal.fire('Error', 'Bulk execution failed midway.', 'error')
        });
      }
    });
  }
}