import { AsyncPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { BehaviorSubject, combineLatest, finalize, map, switchMap } from 'rxjs';
import { EmployeeDocument } from '../../core/models';
import { DocumentService } from '../../core/services/document.service';
import { toErrorMessage, toLoadState } from '../../core/state/load-state';
import { DOCUMENT_ACCEPT, resolveMimeType } from '../../core/utils/document-file.utils';
import { FileSizePipe } from '../../shared/pipes/format.pipes';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorState } from '../../shared/ui/error-state';
import { LoadingState } from '../../shared/ui/loading-state';
import { documentFileValidator } from './document-file.validator';

interface Feedback {
  kind: 'success' | 'error';
  message: string;
}

@Component({
  selector: 'app-employee-documents',
  imports: [AsyncPipe, DatePipe, FileSizePipe, EmptyState, ErrorState, LoadingState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employee-documents.html',
})
export class EmployeeDocuments {
  readonly employeeId = input.required<number>();

  private readonly documents = inject(DocumentService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  private readonly refresh$ = new BehaviorSubject<void>(undefined);

  protected readonly accept = DOCUMENT_ACCEPT;

  /** The chosen (not yet uploaded) file; the validator reports type / size problems. */
  protected readonly fileControl = new FormControl<File | null>(null, {
    validators: [documentFileValidator],
  });

  protected readonly uploading = signal(false);
  protected readonly deletingId = signal<number | null>(null);
  protected readonly confirmDeleteId = signal<number | null>(null);
  protected readonly feedback = signal<Feedback | null>(null);

  /** Re-fetches whenever the employee changes or after an upload / delete. */
  protected readonly state$ = combineLatest([toObservable(this.employeeId), this.refresh$]).pipe(
    switchMap(([employeeId]) =>
      this.documents.getByEmployee(employeeId).pipe(
        map((list) =>
          [...list].sort((a, b) => String(b.uploadedAt).localeCompare(String(a.uploadedAt))),
        ),
        toLoadState(),
      ),
    ),
  );

  protected onFileChosen(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0) ?? null;
    this.feedback.set(null);
    this.fileControl.setValue(file);
    this.fileControl.markAsTouched();
  }

  protected removeSelection(): void {
    this.fileControl.reset(null);
    this.feedback.set(null);
    // Clearing the native input lets the same file be picked again afterwards.
    const input = this.fileInput()?.nativeElement;
    if (input) {
      input.value = '';
    }
  }

  protected upload(): void {
    const file = this.fileControl.value;
    if (!file || this.fileControl.invalid || this.uploading()) {
      return;
    }
    this.uploading.set(true);
    this.feedback.set(null);

    // Only metadata is stored – JSON Server has no binary storage.
    this.documents
      .create({
        employeeId: this.employeeId(),
        fileName: file.name,
        fileSize: file.size,
        mimeType: resolveMimeType(file),
        uploadedAt: new Date().toISOString(),
      })
      .pipe(
        finalize(() => this.uploading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (created) => {
          this.removeSelection();
          this.feedback.set({ kind: 'success', message: `“${created.fileName}” was added.` });
          this.refresh$.next();
        },
        error: (error: unknown) =>
          this.feedback.set({ kind: 'error', message: `Upload failed. ${toErrorMessage(error)}` }),
      });
  }

  protected askDelete(document: EmployeeDocument): void {
    this.confirmDeleteId.set(document.id);
  }

  protected cancelDelete(): void {
    this.confirmDeleteId.set(null);
  }

  protected confirmDelete(document: EmployeeDocument): void {
    this.deletingId.set(document.id);
    this.feedback.set(null);
    this.documents
      .delete(document.id)
      .pipe(
        finalize(() => {
          this.deletingId.set(null);
          this.confirmDeleteId.set(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.feedback.set({ kind: 'success', message: `“${document.fileName}” was deleted.` });
          this.refresh$.next();
        },
        error: (error: unknown) =>
          this.feedback.set({ kind: 'error', message: `Delete failed. ${toErrorMessage(error)}` }),
      });
  }

  protected reload(): void {
    this.refresh$.next();
  }
}
