import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Employee } from '../../core/models/employee.models';
import { EmployeeService } from '../../core/services/employee.service';
import { getErrorMessage } from '../../core/utils/error.utils';

@Component({
  selector: 'app-employee-list',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './employee-list.component.html',
  styleUrl: './employee-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmployeeListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly employeeService = inject(EmployeeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(false);
  protected readonly deletingId = signal('');
  protected readonly errorMessage = signal('');
  protected readonly employees = signal<Employee[]>([]);

  protected readonly searchForm = this.fb.nonNullable.group({
    designation: '',
    department: ''
  });

  protected readonly employeeCount = computed(() => this.employees().length);
  protected readonly departmentCount = computed(
    () => new Set(this.employees().map((employee) => employee.department)).size
  );
  protected readonly averageSalary = computed(() => {
    const employees = this.employees();

    if (!employees.length) {
      return 0;
    }

    return employees.reduce((total, employee) => total + employee.salary, 0) / employees.length;
  });

  ngOnInit(): void {
    this.loadEmployees();
  }

  protected applyFilters(): void {
    this.loadEmployees();
  }

  protected clearFilters(): void {
    this.searchForm.reset({
      designation: '',
      department: ''
    });
    this.loadEmployees();
  }

  protected deleteEmployee(employee: Employee): void {
    if (!window.confirm(`Delete ${employee.first_name} ${employee.last_name}?`)) {
      return;
    }

    this.deletingId.set(employee.id);
    this.errorMessage.set('');

    this.employeeService
      .deleteEmployee(employee.id)
      .pipe(
        finalize(() => this.deletingId.set('')),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.employees.update((employees) => employees.filter(({ id }) => id !== employee.id));
        },
        error: (error) => {
          this.errorMessage.set(getErrorMessage(error));
        }
      });
  }

  protected trackById(_: number, employee: Employee): string {
    return employee.id;
  }

  private loadEmployees(): void {
    const { designation, department } = this.searchForm.getRawValue();

    this.loading.set(true);
    this.errorMessage.set('');

    this.employeeService
      .getEmployees({ designation, department })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (employees) => this.employees.set(employees),
        error: (error) => this.errorMessage.set(getErrorMessage(error))
      });
  }
}
