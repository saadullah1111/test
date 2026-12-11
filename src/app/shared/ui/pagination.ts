import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex flex-col gap-3 border-t border-line px-4 py-3 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between"
    >
      <p class="tabular" aria-live="polite">Showing {{ from() }}–{{ to() }} of {{ total() }}</p>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label class="flex items-center gap-2">
          <span>Rows per page</span>
          <select
            class="rounded-md border border-line-strong bg-surface px-2 py-1"
            [value]="pageSize()"
            (change)="onPageSize($event)"
          >
            @for (option of pageSizeOptions(); track option) {
              <option [value]="option" [selected]="option === pageSize()">{{ option }}</option>
            }
          </select>
        </label>

        <nav class="flex items-center gap-1" aria-label="Pagination">
          <button
            type="button"
            class="btn !px-2.5 !py-1"
            [disabled]="pageIndex() === 0"
            (click)="pageChange.emit(pageIndex() - 1)"
          >
            Previous
          </button>
          <span class="tabular px-2">Page {{ pageIndex() + 1 }} of {{ pageCount() }}</span>
          <button
            type="button"
            class="btn !px-2.5 !py-1"
            [disabled]="pageIndex() >= pageCount() - 1"
            (click)="pageChange.emit(pageIndex() + 1)"
          >
            Next
          </button>
        </nav>
      </div>
    </div>
  `,
})
export class Pagination {
  readonly total = input.required<number>();
  readonly from = input.required<number>();
  readonly to = input.required<number>();
  readonly pageIndex = input.required<number>();
  readonly pageCount = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly pageSizeOptions = input<readonly number[]>([5, 10, 25]);

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  protected onPageSize(event: Event): void {
    this.pageSizeChange.emit(Number((event.target as HTMLSelectElement).value));
  }
}
