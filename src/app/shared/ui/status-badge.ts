import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { EmployeeStatus } from '../../core/models';

const TONES: Readonly<Record<EmployeeStatus, string>> = {
  Active: 'bg-good-tint text-good',
  'On Leave': 'bg-warn-tint text-warn',
  Inactive: 'bg-neutral-tint text-ink-soft',
};

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="inline-block rounded px-2 py-0.5 text-xs font-medium" [class]="tone()">{{
    status()
  }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<EmployeeStatus>();
  protected readonly tone = computed(() => TONES[this.status()] ?? TONES.Inactive);
}
