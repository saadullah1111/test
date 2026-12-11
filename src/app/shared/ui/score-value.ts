import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Shows a score with a colour cue, or an em dash when there is no valid score. */
@Component({
  selector: 'app-score-value',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (score() === null) {
      <span class="text-ink-faint" title="No valid score recorded">—</span>
    } @else {
      <span class="tabular font-semibold" [class]="tone()">{{ score() }}</span>
    }
  `,
})
export class ScoreValue {
  readonly score = input.required<number | null>();

  protected readonly tone = computed(() => {
    const score = this.score();
    if (score === null) {
      return '';
    }
    if (score < 60) {
      return 'text-bad';
    }
    return score >= 80 ? 'text-good' : 'text-ink';
  });
}
