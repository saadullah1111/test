import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { validateDocumentFile } from '../../core/utils/document-file.utils';

/** Reactive Forms wrapper around the pure file rules (type PDF/DOC/DOCX, max 2 MB). */
export const documentFileValidator: ValidatorFn = (
  control: AbstractControl<File | null>,
): ValidationErrors | null => {
  const file = control.value;
  if (!file) {
    return null;
  }
  const message = validateDocumentFile(file);
  return message ? { document: message } : null;
};
