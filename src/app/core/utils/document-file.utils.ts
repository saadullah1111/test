export const MAX_DOCUMENT_SIZE_BYTES = 2 * 1024 * 1024;

const MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export const ALLOWED_DOCUMENT_EXTENSIONS = Object.keys(MIME_BY_EXTENSION);
/** Value for the `accept` attribute of the file input. */
export const DOCUMENT_ACCEPT = ALLOWED_DOCUMENT_EXTENSIONS.map((ext) => `.${ext}`).join(',');

export interface FileLike {
  name: string;
  size: number;
  type: string;
}

function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot === -1 ? '' : fileName.slice(dot + 1).toLowerCase();
}

/**
 * Returns a user-facing error, or `null` when the file may be uploaded.
 * The extension must be allowed; if the browser reports a MIME type it has to match too
 * (browsers often leave it empty for .doc, so an empty type is accepted).
 */
export function validateDocumentFile(file: FileLike): string | null {
  const extension = extensionOf(file.name);
  const expectedMime = MIME_BY_EXTENSION[extension];

  if (!expectedMime) {
    return 'Only PDF, DOC or DOCX files are allowed.';
  }
  if (file.type !== '' && file.type !== expectedMime) {
    return 'The file content does not match its extension. Choose a PDF, DOC or DOCX file.';
  }
  if (file.size <= 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return 'The file is larger than the 2 MB limit.';
  }
  return null;
}

/** MIME type to store as metadata – the browser's value, or the one implied by the extension. */
export function resolveMimeType(file: FileLike): string {
  return file.type || MIME_BY_EXTENSION[extensionOf(file.name)] || 'application/octet-stream';
}
