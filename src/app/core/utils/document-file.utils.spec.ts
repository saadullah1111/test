import {
  MAX_DOCUMENT_SIZE_BYTES,
  resolveMimeType,
  validateDocumentFile,
} from './document-file.utils';

const file = (name: string, size: number, type: string) => ({ name, size, type });

describe('document-file.utils', () => {
  it('accepts PDF, DOC and DOCX files', () => {
    expect(validateDocumentFile(file('cv.pdf', 1000, 'application/pdf'))).toBeNull();
    expect(validateDocumentFile(file('letter.doc', 1000, 'application/msword'))).toBeNull();
    expect(
      validateDocumentFile(
        file(
          'letter.DOCX',
          1000,
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ),
      ),
    ).toBeNull();
  });

  it('accepts a file whose browser MIME type is empty (common for .doc)', () => {
    expect(validateDocumentFile(file('old.doc', 1000, ''))).toBeNull();
  });

  it('rejects other file types and files without an extension', () => {
    expect(validateDocumentFile(file('photo.png', 1000, 'image/png'))).toMatch(/PDF, DOC or DOCX/);
    expect(validateDocumentFile(file('README', 1000, ''))).toMatch(/PDF, DOC or DOCX/);
  });

  it('rejects a renamed file whose MIME type contradicts the extension', () => {
    expect(validateDocumentFile(file('virus.pdf', 1000, 'application/x-msdownload'))).toMatch(
      /does not match/,
    );
  });

  it('enforces the 2 MB limit exactly', () => {
    expect(
      validateDocumentFile(file('a.pdf', MAX_DOCUMENT_SIZE_BYTES, 'application/pdf')),
    ).toBeNull();
    expect(
      validateDocumentFile(file('a.pdf', MAX_DOCUMENT_SIZE_BYTES + 1, 'application/pdf')),
    ).toMatch(/2 MB/);
  });

  it('rejects empty files', () => {
    expect(validateDocumentFile(file('a.pdf', 0, 'application/pdf'))).toMatch(/empty/);
  });

  it('resolves a MIME type for metadata even when the browser gave none', () => {
    expect(resolveMimeType(file('a.pdf', 1, ''))).toBe('application/pdf');
    expect(resolveMimeType(file('a.doc', 1, 'application/msword'))).toBe('application/msword');
  });
});
