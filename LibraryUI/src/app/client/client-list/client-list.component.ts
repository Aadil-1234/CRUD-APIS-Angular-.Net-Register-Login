import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { ClientService } from '../../client.service';
import { Client } from '../../models/client.model';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs/operators';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-client-list',
  templateUrl: './client-list.component.html',
  styleUrls: ['./client-list.component.css']
})
export class ClientListComponent implements OnInit, OnDestroy {
  protected readonly Math = Math;
  clients: any[] = []; 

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

  constructor(private clientService: ClientService, private router: Router) { }

  ngOnInit(): void {
    this.loadClients();

    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(term => {
      this.searchTerm = term;
      this.currentPage = 1;
      this.loadClients();
    });
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
  }

  loadClients(): void {
    this.isLoading = true;
    this.clientService.getClients(this.searchTerm, this.sortBy, this.currentPage, this.pageSize)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: (data) => {
          this.clients = (data.items || []).map((client: any) => ({ ...client, isSelected: false }));
          this.totalCount = data.totalCount || 0;
          this.totalPages = data.totalPages || 0;
          this.currentPage = data.currentPage || 1;
          this.jumpPage = this.currentPage;
          
          this.isAllSelected = false;
          this.updateSelectedCount();
        },
        error: (err) => console.error('Error loading clients', err)
      });
  }

  // --- Bulk Checkbox Actions ---

  checkAllRows(): void {
    this.clients.forEach(client => client.isSelected = this.isAllSelected);
    this.updateSelectedCount();
  }

  checkRow(): void {
    this.isAllSelected = this.clients.every(client => client.isSelected);
    this.updateSelectedCount();
  }

  updateSelectedCount(): void {
    this.selectedCount = this.clients.filter(client => client.isSelected).length;
  }

  deleteSelectedClients(): void {
    const selectedIds = this.clients
      .filter(client => client.isSelected)
      .map(client => client.clientId || client.ClientId || client.id)
      .filter(id => id !== undefined && id !== null);

    if (selectedIds.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Selection Found',
        text: 'Please check at least one client row to execute bulk deletion.',
        confirmButtonColor: '#0d6efd'
      });
      return;
    }

    Swal.fire({
      title: 'Confirm Bulk Deletion',
      text: `Are you absolutely certain you want to permanently prune ${this.selectedCount} client record(s) from PostgreSQL?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, purge records!',
      cancelButtonText: 'Keep them',
      reverseButtons: true
    }).then((result) => {
      if (result.isConfirmed) {
        this.clientService.deleteBulkClients(selectedIds).subscribe({
          next: (response: any) => {
            Swal.fire({
              title: 'Purged!',
              text: response?.message || 'Client logs updated successfully.',
              icon: 'success',
              confirmButtonColor: '#198754',
              timer: 3000
            });
            this.loadClients();
          },
          error: (err) => {
            console.error('Bulk deletion routine failed', err);
            Swal.fire({
              icon: 'error',
              title: 'Wipe Failed',
              text: 'Database rejected the drop chain command sequence.',
              confirmButtonColor: '#dc3545'
            });
          }
        });
      }
    });
  }

  // --- End of Bulk Checkbox Actions ---

  convertToEmployee(id: number, name: string): void {
    Swal.fire({
      title: 'Convert Registry Profile?',
      text: `Are you sure you want to transfer "${name}" from Clients to the Employees division?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ffc107',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, migrate transfer!',
      color: '#000' // Fixed: Changed from invalid textColor to valid color property
    }).then((result) => {
      if (result.isConfirmed) {
        this.isLoading = true;
        this.clientService.convertClientToEmployee(id).subscribe({
          next: (res) => {
            Swal.fire({
              icon: 'success',
              title: 'Migration Complete',
              text: res?.message || 'Profile shifted successfully.',
              timer: 2500
            });
            this.loadClients(); 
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

  onSearch(): void {
    this.searchSubject.next(this.searchTerm);
  }

  onSortChange(): void {
    this.currentPage = 1;
    this.loadClients();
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
      this.loadClients();
    }
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
    this.loadClients();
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

  deleteClient(id: number): void {
    // Upgraded from generic confirmation box to matching SweetAlert2 layout
    Swal.fire({
      title: 'Are you sure?',
      text: 'This individual client entry will be permanently deleted.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, delete it!'
    }).then((result) => {
      if (result.isConfirmed) {
        this.clientService.deleteClient(id).subscribe({
          next: () => {
            Swal.fire({
              title: 'Deleted!',
              text: 'The client record has been removed.',
              icon: 'success',
              timer: 2000
            });
            this.loadClients();
          },
          error: (err) => console.error(err)
        });
      }
    });
  }

  editClient(id: number): void {
    this.router.navigate(['/clients/edit', id]);
  }
}