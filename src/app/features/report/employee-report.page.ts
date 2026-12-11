import { AsyncPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  distinctUntilChanged,
  map,
  of,
  startWith,
} from 'rxjs';
import { LoadState, mapLoadState } from '../../core/state/load-state';
import { DepartmentService } from '../../core/services/department.service';
import { ReportService, parseEmployeeId } from '../../core/services/report.service';
import { MonthLabelPipe, SignedNumberPipe } from '../../shared/pipes/format.pipes';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorState } from '../../shared/ui/error-state';
import { LoadingState } from '../../shared/ui/loading-state';
import { ScoreChart } from '../../shared/ui/score-chart';
import { ScoreValue } from '../../shared/ui/score-value';
import { StatusBadge } from '../../shared/ui/status-badge';
import { EmployeeDocuments } from '../documents/employee-documents';
import { ReportView, buildReportView, buildTasksView } from './report.view';

type ReportPageView = ReportView & { departmentName: string | null };

@Component({
  selector: 'app-employee-report-page',
  imports: [
    AsyncPipe,
    DatePipe,
    DecimalPipe,
    RouterLink,
    MonthLabelPipe,
    SignedNumberPipe,
    EmptyState,
    EmployeeDocuments,
    ErrorState,
    LoadingState,
    ScoreChart,
    ScoreValue,
    StatusBadge,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employee-report.page.html',
})
export class EmployeeReportPage {
  private readonly route = inject(ActivatedRoute);
  private readonly reports = inject(ReportService);
  private readonly departments = inject(DepartmentService);

  private readonly employeeId$ = this.route.paramMap.pipe(
    map((params) => parseEmployeeId(params.get('id'))),
    distinctUntilChanged(),
  );

  private readonly coreRetry$ = new BehaviorSubject<void>(undefined);
  private readonly tasksRetry$ = new BehaviorSubject<void>(undefined);

  /** Core report: employee + performance + attendance, requested in parallel (forkJoin). */
  private readonly core$ = this.reports
    .watchCore(this.employeeId$, this.coreRetry$)
    .pipe(mapLoadState(buildReportView));

  /**
   * Department labels are secondary information. They come from a shared, cached request and
   * never delay or fail the report: until they arrive (or if they fail) the label is simply empty.
   */
  private readonly departmentNames$ = this.departments.getAll().pipe(
    map((list) => new Map(list.map((department) => [department.id, department.name]))),
    catchError(() => of(new Map<number, string>())),
    startWith(new Map<number, string>()),
  );

  protected readonly state$ = combineLatest([this.core$, this.departmentNames$]).pipe(
    map(([state, names]): LoadState<ReportPageView> =>
      state.status === 'success'
        ? {
            status: 'success',
            data: {
              ...state.data,
              departmentName: names.get(state.data.employee.departmentId) ?? null,
            },
          }
        : state,
    ),
  );

  /** Independent stream: a failing tasks API never blocks the report above. */
  protected readonly tasksState$ = this.reports
    .watchTasks(this.employeeId$, this.tasksRetry$)
    .pipe(mapLoadState(buildTasksView));

  protected retryReport(): void {
    this.coreRetry$.next();
  }

  protected retryTasks(): void {
    this.tasksRetry$.next();
  }
}
