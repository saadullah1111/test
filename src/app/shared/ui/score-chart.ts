import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ChartData, ChartOptions } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

export interface ChartSeries {
  label: string;
  /** One value per label; `null` leaves a visible gap (missing month). */
  values: (number | null)[];
  color: string;
}

/** Line chart of monthly scores. Reused by the report and the comparison screen. */
@Component({
  selector: 'app-score-chart',
  imports: [BaseChartDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-64 sm:h-72">
      <canvas
        baseChart
        type="line"
        [data]="data()"
        [options]="options()"
        [legend]="showLegend()"
        role="img"
        [attr.aria-label]="ariaLabel()"
      ></canvas>
    </div>
  `,
})
export class ScoreChart {
  readonly labels = input.required<string[]>();
  readonly series = input.required<ChartSeries[]>();
  readonly ariaLabel = input('Monthly performance score');

  protected readonly showLegend = computed(() => this.series().length > 1);

  protected readonly data = computed<ChartData<'line'>>(() => ({
    labels: this.labels(),
    datasets: this.series().map((series) => ({
      label: series.label,
      data: series.values,
      borderColor: series.color,
      backgroundColor: series.color,
      pointRadius: 4,
      pointHoverRadius: 6,
      borderWidth: 2,
      tension: 0.25,
      // A missing month stays a gap; the line is not drawn across it.
      spanGaps: false,
    })),
  }));

  protected readonly options = computed<ChartOptions<'line'>>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: this.showLegend(), position: 'bottom' },
      tooltip: {
        callbacks: {
          label: (context) =>
            `${context.dataset.label}: ${context.parsed.y === null ? 'no data' : context.parsed.y}`,
        },
      },
    },
    scales: {
      // A full 0–100 axis keeps small month-to-month moves honest.
      y: { min: 0, max: 100, ticks: { stepSize: 20 }, grid: { color: '#e6eaf0' } },
      x: { grid: { display: false } },
    },
  }));
}
