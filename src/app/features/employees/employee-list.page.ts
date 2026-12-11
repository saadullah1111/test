import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { combineLatest, debounceTime, distinctUntilChanged, map } from 'rxjs';
import { Department, EmployeeStatus } from '../../core/models';
import { LoadState } from '../../core/state/load-state';
import { WorkforceStore } from '../../core/state/workforce.store';
import {
  EmployeeListQuery,
  EmployeePage,
  EmployeeRow,
  PAGE_SIZE_OPTIONS,
  SCORE_RANGE_OPTIONS,
  ScoreRange,
  applyEmployeeQuery,
  buildEmployeeRows,
  hasActiveFilters,
} from '../../core/utils/employee-list.utils';
import { SortField } from '../../core/utils/performance.utils';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorState } from '../../shared/ui/error-state';
import { LoadingState } from '../../shared/ui/loading-state';
import { Pagination } from '../../shared/ui/pagination';
import { ScoreValue } from '../../shared/ui/score-value';
import { StatusBadge } from '../../shared/ui/status-badge';
import { EmployeeListState } from './employee-list.state';

const SEARCH_DEBOUNCE_MS = 300;

interface ListView {
  departments: Department[];
  query: EmployeeListQuery;
  page: EmployeePage;
  filtersActive: boolean;
}

@Component({
  selector: 'app-employee-list-page',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    RouterLink,
    EmptyState,
    ErrorState,
    LoadingState,
    Pagination,
    ScoreValue,
    StatusBadge,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employee-list.page.html',
})
export class EmployeeListPage {
  private readonly store = inject(WorkforceStore);
  private readonly listState = inject(EmployeeListState);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly scoreRanges = SCORE_RANGE_OPTIONS;
  protected readonly pageSizes = PAGE_SIZE_OPTIONS;
  protected readonly statuses: readonly EmployeeStatus[] = ['Active', 'On Leave', 'Inactive'];

  /** Form is seeded from the saved query so returning from a report restores the filters. */
  protected readonly form = new FormGroup({
    search: new FormControl(this.listState.snapshot.search, { nonNullable: true }),
    departmentId: new FormControl<number | null>(this.listState.snapshot.departmentId),
    status: new FormControl<EmployeeStatus | null>(this.listState.snapshot.status),
    scoreRange: new FormControl<ScoreRange>(this.listState.snapshot.scoreRange, {
      nonNullable: true,
    }),
  });

  /**
   * Rows are rebuilt only when API data changes; the (cheap, local) filter/sort/page step
   * re-runs when the query changes. No HTTP request is made while filtering.
   */
  private readonly rows$ = this.store.state$.pipe(
    map((state): LoadState<{ rows: EmployeeRow[]; departments: Department[] }> =>
      state.status === 'success'
        ? {
            status: 'success',
            data: {
              rows: buildEmployeeRows(
                state.data.employees,
                state.data.departments,
                state.data.performance,
              ),
              departments: state.data.departments,
            },
          }
        : state,
    ),
  );

  protected readonly state$ = combineLatest([this.rows$, this.listState.query$]).pipe(
    map(([rows, query]): LoadState<ListView> => {
      if (rows.status !== 'success') {
        return rows;
      }
      return {
        status: 'success',
        data: {
          departments: rows.data.departments,
          query,
          page: applyEmployeeQuery(rows.data.rows, query),
          filtersActive: hasActiveFilters(query),
        },
      };
    }),
  );

  constructor() {
    const controls = this.form.controls;

    // Search is local filtering, so debouncing only avoids re-rendering on every keystroke.
    controls.search.valueChanges
      .pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((search) => this.listState.patch({ search }));

    controls.departmentId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((departmentId) => this.listState.patch({ departmentId }));

    controls.status.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((status) => this.listState.patch({ status }));

    controls.scoreRange.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((scoreRange) => this.listState.patch({ scoreRange }));
  }

  protected resetFilters(): void {
    // Emitting the reset through the form also cancels a search still waiting in the debounce.
    this.form.reset({ search: '', departmentId: null, status: null, scoreRange: 'all' });
    this.listState.resetFilters();
  }

  protected toggleSort(field: SortField, query: EmployeeListQuery): void {
    if (query.sortBy === field) {
      this.listState.patch({ sortDirection: query.sortDirection === 'asc' ? 'desc' : 'asc' });
    } else {
      // Names read best A→Z, scores best high→low.
      this.listState.patch({ sortBy: field, sortDirection: field === 'name' ? 'asc' : 'desc' });
    }
  }

  protected ariaSort(
    query: EmployeeListQuery,
    field: SortField,
  ): 'ascending' | 'descending' | 'none' {
    if (query.sortBy !== field) {
      return 'none';
    }
    return query.sortDirection === 'asc' ? 'ascending' : 'descending';
  }

  protected setPage(pageIndex: number): void {
    this.listState.patch({ pageIndex });
  }

  protected setPageSize(pageSize: number): void {
    this.listState.patch({ pageSize });
  }

  protected reload(): void {
    this.store.reload();
  }
}
