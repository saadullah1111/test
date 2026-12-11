import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, forkJoin, shareReplay, switchMap } from 'rxjs';
import { Attendance, Department, Employee, Performance } from '../models';
import { AttendanceService } from '../services/attendance.service';
import { DepartmentService } from '../services/department.service';
import { EmployeeService } from '../services/employee.service';
import { PerformanceService } from '../services/performance.service';
import { LoadState, toLoadState } from './load-state';

export interface WorkforceData {
  employees: Employee[];
  departments: Department[];
  performance: Performance[];
  attendance: Attendance[];
}

/**
 * Workforce-wide data shared by the dashboard, the employee list and the comparison page.
 * It is fetched once (four parallel requests) and replayed to every subscriber, so moving
 * between those screens does not hit the API again. `reload()` is the retry / refresh hook.
 */
@Injectable({ providedIn: 'root' })
export class WorkforceStore {
  private readonly employees = inject(EmployeeService);
  private readonly departments = inject(DepartmentService);
  private readonly performance = inject(PerformanceService);
  private readonly attendance = inject(AttendanceService);

  private readonly reloadTrigger$ = new BehaviorSubject<void>(undefined);

  readonly state$: Observable<LoadState<WorkforceData>> = this.reloadTrigger$.pipe(
    switchMap(() =>
      forkJoin({
        employees: this.employees.getAll(),
        departments: this.departments.getAll(),
        performance: this.performance.getAll(),
        attendance: this.attendance.getAll(),
      }).pipe(toLoadState()),
    ),
    shareReplay({ bufferSize: 1, refCount: false }),
  );

  reload(): void {
    this.reloadTrigger$.next();
  }
}
