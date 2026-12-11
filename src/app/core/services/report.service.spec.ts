import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { makeAttendance, makeEmployee, makePerformance, makeTask } from '../testing/fixtures';
import { LoadState } from '../state/load-state';
import { EmployeeReportData, ReportService, parseEmployeeId } from './report.service';

const BASE = 'http://localhost:3000';

describe('ReportService', () => {
  let service: ReportService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReportService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** The three requests that make up the core report for one employee. */
  function coreRequests(id: number) {
    return {
      employee: http.expectOne(`${BASE}/employees/${id}`),
      performance: http.expectOne(
        (r) => r.url === `${BASE}/performance` && r.params.get('employeeId') === String(id),
      ),
      attendance: http.expectOne(
        (r) => r.url === `${BASE}/attendance` && r.params.get('employeeId') === String(id),
      ),
    };
  }

  function flushCore(
    requests: Record<'employee' | 'performance' | 'attendance', TestRequest>,
    id: number,
  ) {
    requests.employee.flush(makeEmployee({ id, name: `Employee ${id}` }));
    requests.performance.flush([makePerformance(id, '2026-09', 80)]);
    requests.attendance.flush([makeAttendance(id, '2026-09', 90)]);
  }

  describe('loadCore (parallel API call challenge)', () => {
    it('starts employee, performance and attendance requests at the same time', () => {
      let result: EmployeeReportData | undefined;
      service.loadCore(101).subscribe((value) => (result = value));

      // All three are already in flight before any response arrived => requested concurrently,
      // not one after the other.
      const requests = coreRequests(101);
      expect(result).toBeUndefined();

      requests.employee.flush(makeEmployee({ id: 101 }));
      requests.performance.flush([makePerformance(101, '2026-09', 80)]);
      expect(result).toBeUndefined(); // still waiting for attendance – no partial report

      requests.attendance.flush([makeAttendance(101, '2026-09', 90)]);
      expect(result?.employee.id).toBe(101);
      expect(result?.performance).toHaveLength(1);
      expect(result?.attendance).toHaveLength(1);
    });

    it('fails as a whole when one request fails, never emitting partial data', () => {
      const emitted: EmployeeReportData[] = [];
      let failed = false;
      service
        .loadCore(101)
        .subscribe({ next: (v) => emitted.push(v), error: () => (failed = true) });

      const requests = coreRequests(101);
      requests.employee.flush(makeEmployee({ id: 101 }));
      requests.performance.flush([]);
      requests.attendance.flush('boom', { status: 500, statusText: 'Server Error' });

      expect(failed).toBe(true);
      expect(emitted).toEqual([]);
    });
  });

  describe('watchCore', () => {
    it('emits loading → success for the selected employee', () => {
      const id$ = new BehaviorSubject<number | null>(101);
      const states: LoadState<EmployeeReportData>[] = [];
      service.watchCore(id$, new BehaviorSubject<void>(undefined)).subscribe((s) => states.push(s));

      expect(states.map((s) => s.status)).toEqual(['loading']);
      flushCore(coreRequests(101), 101);
      expect(states.map((s) => s.status)).toEqual(['loading', 'success']);
    });

    it('cancels the previous employee’s requests so a stale response cannot overwrite the report', () => {
      const id$ = new Subject<number | null>();
      const states: LoadState<EmployeeReportData>[] = [];
      service.watchCore(id$, new BehaviorSubject<void>(undefined)).subscribe((s) => states.push(s));

      id$.next(101);
      const first = coreRequests(101);

      // User opens another employee before 101 has answered.
      id$.next(102);
      const second = coreRequests(102);

      expect(first.employee.cancelled).toBe(true);
      expect(first.performance.cancelled).toBe(true);
      expect(first.attendance.cancelled).toBe(true);

      flushCore(second, 102);

      const last = states.at(-1);
      expect(last?.status).toBe('success');
      expect(last?.status === 'success' && last.data.employee.id).toBe(102);
      // 101 never produced a success state.
      expect(states.filter((s) => s.status === 'success')).toHaveLength(1);
    });

    it('turns a failed request into an error state and retries on demand', () => {
      const retry$ = new BehaviorSubject<void>(undefined);
      const states: LoadState<EmployeeReportData>[] = [];
      service
        .watchCore(new BehaviorSubject<number | null>(101), retry$)
        .subscribe((s) => states.push(s));

      const failing = coreRequests(101);
      failing.employee.flush('nope', { status: 404, statusText: 'Not Found' });
      // forkJoin fails fast: the sibling requests are cancelled rather than left running.
      expect(failing.performance.cancelled).toBe(true);
      expect(failing.attendance.cancelled).toBe(true);
      expect(states.at(-1)).toMatchObject({ status: 'error' });

      retry$.next();
      expect(states.at(-1)?.status).toBe('loading');
      flushCore(coreRequests(101), 101);
      expect(states.at(-1)?.status).toBe('success');
    });

    it('reports an invalid id without calling the API', () => {
      const states: LoadState<EmployeeReportData>[] = [];
      service
        .watchCore(new BehaviorSubject<number | null>(null), new BehaviorSubject<void>(undefined))
        .subscribe((s) => states.push(s));
      expect(states).toEqual([{ status: 'error', message: 'This employee id is not valid.' }]);
      http.expectNone(() => true);
    });
  });

  describe('watchTasks (independent loading)', () => {
    it('a failing tasks request does not affect the core report', () => {
      const id$ = new BehaviorSubject<number | null>(101);
      const retry$ = new BehaviorSubject<void>(undefined);
      const coreStates: LoadState<EmployeeReportData>[] = [];
      const taskStates: LoadState<unknown>[] = [];

      service.watchCore(id$, retry$).subscribe((s) => coreStates.push(s));
      service
        .watchTasks(id$, new BehaviorSubject<void>(undefined))
        .subscribe((s) => taskStates.push(s));

      // Tasks start immediately, alongside the core requests – not after them.
      const tasks = http.expectOne(
        (r) => r.url === `${BASE}/tasks` && r.params.get('employeeId') === '101',
      );
      const core = coreRequests(101);

      tasks.flush('down', { status: 500, statusText: 'Server Error' });
      flushCore(core, 101);

      expect(taskStates.at(-1)?.status).toBe('error');
      expect(coreStates.at(-1)?.status).toBe('success');
    });

    it('delivers tasks when the request succeeds', () => {
      const states: LoadState<unknown>[] = [];
      service
        .watchTasks(new BehaviorSubject<number | null>(101), new BehaviorSubject<void>(undefined))
        .subscribe((s) => states.push(s));
      http
        .expectOne((r) => r.url === `${BASE}/tasks`)
        .flush([makeTask({ id: 1, employeeId: 101 })]);
      expect(states.at(-1)).toMatchObject({ status: 'success', data: [{ id: 1 }] });
    });
  });
});

describe('parseEmployeeId', () => {
  it('accepts positive integers only', () => {
    expect(parseEmployeeId('101')).toBe(101);
    for (const bad of [null, undefined, '', '0', '-3', '1.5', 'abc', '12abc', ' ']) {
      expect(parseEmployeeId(bad)).toBeNull();
    }
  });
});
