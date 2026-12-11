import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex flex-col items-start gap-3 rounded-md border border-bad/30 bg-bad-tint px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
      role="alert"
    >
      <div>
        <p class="text-sm font-semibold text-bad">{{ title() }}</p>
        <p class="mt-0.5 text-sm text-ink-soft">{{ message() }}</p>
      </div>
      @if (retryable()) {
        <button type="button" class="btn shrink-0" (click)="retry.emit()">Try again</button>
      }
    </div>
  `,
})
export class ErrorState {
  readonly title = input('Something went wrong');
  readonly message = input.required<string>();
  readonly retryable = input(true);
  readonly retry = output<void>();
}
