import { HttpErrorResponse } from '@angular/common/http';
import { Observable, OperatorFunction, catchError, map, of, startWith } from 'rxjs';

/** Discriminated union describing an async request – templates switch on `status`. */
export type LoadState<T> =
  { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; message: string };

export function toErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Cannot reach the API. Check that JSON Server is running (npm run api).';
    }
    if (error.status === 404) {
      return 'The requested record was not found.';
    }
    return `The server responded with an error (${error.status}).`;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

/**
 * Turns a one-shot request into a stream of `loading → success | error`.
 * Errors are caught here so one failing request never kills the surrounding stream.
 */
export function toLoadState<T>(): OperatorFunction<T, LoadState<T>> {
  return (source: Observable<T>) =>
    source.pipe(
      map((data): LoadState<T> => ({ status: 'success', data })),
      catchError((error: unknown) =>
        of<LoadState<T>>({ status: 'error', message: toErrorMessage(error) }),
      ),
      startWith<LoadState<T>>({ status: 'loading' }),
    );
}

/** Maps the data of a successful state, passing `loading` and `error` through unchanged. */
export function mapLoadState<T, R>(
  project: (data: T) => R,
): OperatorFunction<LoadState<T>, LoadState<R>> {
  return map((state): LoadState<R> =>
    state.status === 'success' ? { status: 'success', data: project(state.data) } : state,
  );
}
