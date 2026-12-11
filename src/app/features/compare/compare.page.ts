import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { combineLatest, map, startWith } from 'rxjs';
import { Employee } from '../../core/models';
import { LoadState } from '../../core/state/load-state';
import { WorkforceStore } from '../../core/state/workforce.store';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorState } from '../../shared/ui/error-state';
import { LoadingState } from '../../shared/ui/loading-state';
import { ScoreChart } from '../../shared/ui/score-chart';
import { StatusBadge } from '../../shared/ui/status-badge';
import { CompareView, buildCompareView } from './compare.view';

/** Group-level rule: the same employee cannot be selected twice. */
function differentEmployees(group: AbstractControl): ValidationErrors | null {
  const a = group.get('employeeAId')?.value as number | null;
  const b = group.get('employeeBId')?.value as number | null;
  return a !== null && b !== null && a === b ? { sameEmployee: true } : null;
}

interface CompareState {
  employees: Employee[];
  comparison: CompareView | null;
}

@Component({
  selector: 'app-compare-page',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    RouterLink,
    EmptyState,
    ErrorState,
    LoadingState,
    ScoreChart,
    StatusBadge,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './compare.page.html',
})
export class ComparePage {
  private readonly store = inject(WorkforceStore);

  protected readonly form = new FormGroup(
    {
      employeeAId: new FormControl<number | null>(null),
      employeeBId: new FormControl<number | null>(null),
    },
    { validators: differentEmployees },
  );

  protected readonly state$ = combineLatest([
    this.store.state$,
    this.form.valueChanges.pipe(startWith(this.form.value)),
  ]).pipe(
    map(([state, selection]): LoadState<CompareState> => {
      if (state.status !== 'success') {
        return state;
      }
      const employees = [...state.data.employees].sort((a, b) => a.name.localeCompare(b.name));
      return {
        status: 'success',
        data: {
          employees,
          comparison: this.form.valid
            ? buildCompareView(
                state.data,
                selection.employeeAId ?? null,
                selection.employeeBId ?? null,
              )
            : null,
        },
      };
    }),
  );

  protected swap(): void {
    const { employeeAId, employeeBId } = this.form.getRawValue();
    this.form.setValue({ employeeAId: employeeBId, employeeBId: employeeAId });
  }

  protected reload(): void {
    this.store.reload();
  }
}
