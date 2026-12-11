import { AsyncPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WorkforceStore } from '../../core/state/workforce.store';
import { mapLoadState } from '../../core/state/load-state';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorState } from '../../shared/ui/error-state';
import { LoadingState } from '../../shared/ui/loading-state';
import { ScoreValue } from '../../shared/ui/score-value';
import { buildDashboardView } from './dashboard.view';

@Component({
  selector: 'app-dashboard-page',
  imports: [AsyncPipe, DecimalPipe, RouterLink, EmptyState, ErrorState, LoadingState, ScoreValue],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.page.html',
})
export class DashboardPage {
  private readonly store = inject(WorkforceStore);

  protected readonly state$ = this.store.state$.pipe(mapLoadState(buildDashboardView));

  protected reload(): void {
    this.store.reload();
  }
}
