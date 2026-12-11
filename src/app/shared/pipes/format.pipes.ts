import { Pipe, PipeTransform } from '@angular/core';
import { formatMonthLabel } from '../../core/utils/month.utils';

/** `'2026-07'` → `'Jul 2026'` */
@Pipe({ name: 'monthLabel' })
export class MonthLabelPipe implements PipeTransform {
  transform(month: string | null | undefined): string {
    return month ? formatMonthLabel(month) : '—';
  }
}

/** `3` → `'+3'`, `-2.5` → `'−2.5'`, `0` → `'0'`. Display formatting only. */
@Pipe({ name: 'signed' })
export class SignedNumberPipe implements PipeTransform {
  transform(value: number | null | undefined, suffix = ''): string {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return '—';
    }
    if (value === 0) {
      return `0${suffix}`;
    }
    const magnitude = Math.abs(value).toLocaleString('en', { maximumFractionDigits: 2 });
    return `${value > 0 ? '+' : '−'}${magnitude}${suffix}`;
  }
}

/** Bytes → `'1.4 MB'`, `'320 KB'`, `'512 B'` */
@Pipe({ name: 'fileSize' })
export class FileSizePipe implements PipeTransform {
  transform(bytes: number | null | undefined): string {
    if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) {
      return '—';
    }
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
}
