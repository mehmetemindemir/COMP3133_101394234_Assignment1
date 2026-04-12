import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Employee } from '../../core/models/employee.models';
import { EmployeeService } from '../../core/services/employee.service';
import { getErrorMessage } from '../../core/utils/error.utils';

@Component({
  selector: 'app-employee-detail',
  imports: [CommonModule, RouterLink],
  templateUrl: './employee-detail.component.html',
  styleUrl: './employee-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmployeeDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly employeeService = inject(EmployeeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly employee = signal<Employee | null>(null);

  ngOnInit(): void {
    const employeeId = this.route.snapshot.paramMap.get('id');

    if (!employeeId) {
      this.errorMessage.set('Missing employee id.');
      return;
    }

    this.loading.set(true);

    this.employeeService
      .getEmployeeById(employeeId)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (employee) => this.employee.set(employee),
        error: (error) => this.errorMessage.set(getErrorMessage(error))
      });
  }
}
