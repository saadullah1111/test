import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center gap-1 px-4 py-12 text-center">
      <p class="text-base font-semibold">{{ title() }}</p>
      @if (message()) {
        <p class="max-w-md text-sm text-ink-soft">{{ message() }}</p>
      }
      <div class="mt-3 empty:hidden"><ng-content /></div>
    </div>
  `,
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly message = input('');
}
