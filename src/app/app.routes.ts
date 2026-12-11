import { Routes } from '@angular/router';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

/**
 * Chart.js is only needed on the two screens that draw charts. Providing it at route level
 * keeps it out of the initial bundle – the dashboard and list load without it.
 */
const chartProviders = [provideCharts(withDefaultRegisterables())];

/** Every screen is lazy-loaded so the first bundle only contains the shell. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    title: 'Dashboard · Employee Performance',
    loadComponent: () => import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
  },
  {
    path: 'employees',
    title: 'Employees · Employee Performance',
    loadComponent: () =>
      import('./features/employees/employee-list.page').then((m) => m.EmployeeListPage),
  },
  {
    path: 'employees/:id/report',
    title: 'Performance report · Employee Performance',
    providers: chartProviders,
    loadComponent: () =>
      import('./features/report/employee-report.page').then((m) => m.EmployeeReportPage),
  },
  {
    path: 'compare',
    title: 'Compare · Employee Performance',
    providers: chartProviders,
    loadComponent: () => import('./features/compare/compare.page').then((m) => m.ComparePage),
  },
  {
    path: '**',
    title: 'Page not found · Employee Performance',
    loadComponent: () => import('./features/not-found/not-found.page').then((m) => m.NotFoundPage),
  },
];
