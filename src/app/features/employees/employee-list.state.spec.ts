import { TestBed } from '@angular/core/testing';
import { DEFAULT_EMPLOYEE_QUERY } from '../../core/utils/employee-list.utils';
import { EmployeeListState } from './employee-list.state';

describe('EmployeeListState', () => {
  let state: EmployeeListState;

  beforeEach(() => {
    state = TestBed.inject(EmployeeListState);
  });

  it('changing one filter leaves the other filters untouched', () => {
    state.patch({ search: 'ali' });
    state.patch({ departmentId: 1 });
    state.patch({ scoreRange: '80plus' });
    state.patch({ status: 'Active' });

    expect(state.snapshot).toMatchObject({
      search: 'ali',
      departmentId: 1,
      scoreRange: '80plus',
      status: 'Active',
    });

    state.patch({ departmentId: null });
    expect(state.snapshot).toMatchObject({ search: 'ali', scoreRange: '80plus', status: 'Active' });
  });

  it('returns to the first page when a filter changes, but not on a page change', () => {
    state.patch({ pageIndex: 3 });
    expect(state.snapshot.pageIndex).toBe(3);

    state.patch({ status: 'Inactive' });
    expect(state.snapshot.pageIndex).toBe(0);
  });

  it('does not emit when nothing actually changed', () => {
    const emissions: unknown[] = [];
    const subscription = state.query$.subscribe((query) => emissions.push(query));
    state.patch({ search: 'x' });
    state.patch({ search: 'x' });
    subscription.unsubscribe();
    expect(emissions).toHaveLength(2); // initial value + one real change
  });

  it('reset clears the four filters but keeps sort order and page size', () => {
    state.patch({ search: 'a', departmentId: 2, status: 'Active', scoreRange: 'below60' });
    state.patch({ sortBy: 'score', sortDirection: 'desc' });
    state.patch({ pageSize: 25 });

    state.resetFilters();

    expect(state.snapshot).toEqual({
      ...DEFAULT_EMPLOYEE_QUERY,
      sortBy: 'score',
      sortDirection: 'desc',
      pageSize: 25,
    });
  });
});
