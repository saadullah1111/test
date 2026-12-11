import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { DEFAULT_EMPLOYEE_QUERY, EmployeeListQuery } from '../../core/utils/employee-list.utils';

/**
 * Holds the listing's search / filter / sort / page state in one place so it survives
 * navigating to a report and back. It lives in a service rather than in the component for
 * exactly that reason.
 */
@Injectable({ providedIn: 'root' })
export class EmployeeListState {
  private readonly queryState$ = new BehaviorSubject<EmployeeListQuery>({
    ...DEFAULT_EMPLOYEE_QUERY,
  });

  readonly query$ = this.queryState$.asObservable();

  get snapshot(): EmployeeListQuery {
    return this.queryState$.value;
  }

  /**
   * Applies a partial change. Only the keys you pass are touched, so changing one filter
   * never clears another. The page index goes back to the first page unless the change
   * is itself a page change.
   */
  patch(changes: Partial<EmployeeListQuery>): void {
    const current = this.queryState$.value;
    const next: EmployeeListQuery = {
      ...current,
      ...changes,
      pageIndex: changes.pageIndex ?? 0,
    };
    if (
      (Object.keys(next) as (keyof EmployeeListQuery)[]).every((key) => next[key] === current[key])
    ) {
      return;
    }
    this.queryState$.next(next);
  }

  /** Clears the four filters; sort order and page size are preferences and are kept. */
  resetFilters(): void {
    this.patch({
      search: DEFAULT_EMPLOYEE_QUERY.search,
      departmentId: DEFAULT_EMPLOYEE_QUERY.departmentId,
      status: DEFAULT_EMPLOYEE_QUERY.status,
      scoreRange: DEFAULT_EMPLOYEE_QUERY.scoreRange,
    });
  }
}
