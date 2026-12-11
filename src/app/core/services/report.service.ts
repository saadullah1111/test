import { Injectable, inject } from '@angular/core';
import { Observable, combineLatest, forkJoin, of, switchMap } from 'rxjs';
import { Attendance, Employee, Performance, Task } from '../models';
import { LoadState, toLoadState } from '../state/load-state';
import { AttendanceService } from './attendance.service';
import { EmployeeService } from './employee.service';
import { PerformanceService } from './performance.service';
import { TaskService } from './task.service';

/** Everything the core report needs – all three parts must be present to render it. */
export interface EmployeeReportData {
  employee: Employee;
  performance: Performance[];
  attendance: Attendance[];
}

/** `'101'` → `101`; anything that is not a positive integer → `null`. */
export function parseEmployeeId(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined || !/^\d+$/.test(raw.trim())) {
    return null;
  }
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly employees = inject(EmployeeService);
  private readonly performance = inject(PerformanceService);
  private readonly attendance = inject(AttendanceService);
  private readonly tasks = inject(TaskService);

  /**
   * Employee details, performance history and attendance are requested **at the same time**.
   * `forkJoin` subscribes to all three immediately and emits once, only after every one has
   * completed. If any fails, the whole thing errors – no partial report is ever produced.
   */
  loadCore(employeeId: number): Observable<EmployeeReportData> {
    return forkJoin({
      employee: this.employees.getById(employeeId),
      performance: this.performance.getByEmployee(employeeId),
      attendance: this.attendance.getByEmployee(employeeId),
    });
  }

  /**
   * Stream of report states for the selected employee.
   *
   * `switchMap` is what prevents stale data: when the id changes (or retry is pressed)
   * the previous inner request is unsubscribed – and therefore cancelled – so a slow
   * response for employee A can never overwrite the report of employee B.
   */
  watchCore(
    employeeId$: Observable<number | null>,
    retry$: Observable<void>,
  ): Observable<LoadState<EmployeeReportData>> {
    return combineLatest([employeeId$, retry$]).pipe(
      switchMap(([employeeId]) =>
        employeeId === null
          ? of<LoadState<EmployeeReportData>>({
              status: 'error',
              message: 'This employee id is not valid.',
            })
          : this.loadCore(employeeId).pipe(toLoadState()),
      ),
    );
  }

  /**
   * Tasks load on their own stream, started alongside (not inside) the core request,
   * so a failing tasks API only affects the tasks panel and has its own retry.
   */
  watchTasks(
    employeeId$: Observable<number | null>,
    retry$: Observable<void>,
  ): Observable<LoadState<Task[]>> {
    return combineLatest([employeeId$, retry$]).pipe(
      switchMap(([employeeId]) =>
        employeeId === null
          ? of<LoadState<Task[]>>({ status: 'success', data: [] })
          : this.tasks.getByEmployee(employeeId).pipe(toLoadState()),
      ),
    );
  }
}
