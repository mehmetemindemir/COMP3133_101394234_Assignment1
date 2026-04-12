import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'signup',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/signup/signup.component').then((m) => m.SignupComponent)
  },
  {
    path: 'employees',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/employees/employee-list.component').then((m) => m.EmployeeListComponent)
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/employees/employee-form.component').then((m) => m.EmployeeFormComponent)
      },
      {
        path: ':id',
        loadComponent: () =>
          import('./pages/employees/employee-detail.component').then((m) => m.EmployeeDetailComponent)
      },
      {
        path: ':id/edit',
        loadComponent: () =>
          import('./pages/employees/employee-form.component').then((m) => m.EmployeeFormComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
