import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyState } from '../../shared/ui/empty-state';

@Component({
  selector: 'app-not-found-page',
  imports: [EmptyState, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel">
      <app-empty-state title="Page not found" message="The address you opened does not exist.">
        <a routerLink="/dashboard" class="btn btn-primary">Go to dashboard</a>
      </app-empty-state>
    </section>
  `,
})
export class NotFoundPage {}
