import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex items-center justify-center gap-3 px-4 py-12 text-sm text-ink-soft"
      role="status"
      aria-live="polite"
    >
      <span
        class="size-4 animate-spin rounded-full border-2 border-line-strong border-t-brand"
        aria-hidden="true"
      ></span>
      <span>{{ label() }}</span>
    </div>
  `,
})
export class LoadingState {
  readonly label = input('Loading…');
}
