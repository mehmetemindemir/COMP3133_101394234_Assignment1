import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Employee, EmployeeFormValue } from '../../core/models/employee.models';
import { EmployeeService } from '../../core/services/employee.service';
import { getErrorMessage } from '../../core/utils/error.utils';

@Component({
  selector: 'app-employee-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './employee-form.component.html',
  styleUrl: './employee-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmployeeFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employeeService = inject(EmployeeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly employeeId = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly photoPreview = signal('');

  protected readonly isEditMode = computed(() => Boolean(this.employeeId()));
  protected readonly pageTitle = computed(() =>
    this.isEditMode() ? 'Update employee information' : 'Add a new employee'
  );

  protected readonly form = this.fb.nonNullable.group({
    first_name: ['', [Validators.required]],
    last_name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    gender: ['Male', [Validators.required]],
    designation: ['', [Validators.required]],
    salary: [1000, [Validators.required, Validators.min(1000)]],
    date_of_joining: ['', [Validators.required]],
    department: ['', [Validators.required]],
    employee_photo: ['']
  });

  ngOnInit(): void {
    const employeeId = this.route.snapshot.paramMap.get('id');

    if (!employeeId) {
      return;
    }

    this.employeeId.set(employeeId);
    this.loading.set(true);

    this.employeeService
      .getEmployeeById(employeeId)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (employee) => this.populateForm(employee),
        error: (error) => this.errorMessage.set(getErrorMessage(error))
      });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    const payload = this.createPayload();
    const request$ = this.employeeId()
      ? this.employeeService.updateEmployee(this.employeeId()!, payload)
      : this.employeeService.addEmployee(payload);

    request$
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (employee) => {
          this.router.navigate(['/employees', employee.id]);
        },
        error: (error) => this.errorMessage.set(getErrorMessage(error))
      });
  }

  protected handlePhotoFileSelection(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      this.form.patchValue({ employee_photo: result });
      this.photoPreview.set(result);
    };
    reader.readAsDataURL(file);
  }

  protected removePhoto(): void {
    this.form.patchValue({ employee_photo: '' });
    this.photoPreview.set('');
  }

  private populateForm(employee: Employee): void {
    this.form.patchValue({
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      gender: employee.gender,
      designation: employee.designation,
      salary: employee.salary,
      date_of_joining: employee.date_of_joining.slice(0, 10),
      department: employee.department,
      employee_photo: employee.employee_photo || ''
    });

    this.photoPreview.set(employee.employee_photo || '');
  }

  private createPayload(): EmployeeFormValue {
    const rawValue = this.form.getRawValue();

    return {
      first_name: rawValue.first_name.trim(),
      last_name: rawValue.last_name.trim(),
      email: rawValue.email.trim(),
      gender: rawValue.gender,
      designation: rawValue.designation.trim(),
      salary: Number(rawValue.salary),
      date_of_joining: rawValue.date_of_joining,
      department: rawValue.department.trim(),
      employee_photo: rawValue.employee_photo.trim()
    };
  }
}
