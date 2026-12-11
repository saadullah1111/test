import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmployeeDocument } from '../../core/models';
import { EmployeeDocuments } from './employee-documents';

const BASE = 'http://localhost:3000';
const MB = 1024 * 1024;

describe('EmployeeDocuments', () => {
  let fixture: ComponentFixture<EmployeeDocuments>;
  let http: HttpTestingController;

  const element = () => fixture.nativeElement as HTMLElement;
  const uploadButton = () =>
    Array.from(element().querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Upload'),
    )!;

  async function settle() {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function expectList(documents: EmployeeDocument[]) {
    http
      .expectOne(
        (r) =>
          r.method === 'GET' &&
          r.url === `${BASE}/documents` &&
          r.params.get('employeeId') === '101',
      )
      .flush(documents);
  }

  async function chooseFile(file: File) {
    const input = element().querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: { length: 1, 0: file, item: () => file },
    });
    input.dispatchEvent(new Event('change'));
    await settle();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [EmployeeDocuments],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EmployeeDocuments);
    fixture.componentRef.setInput('employeeId', 101);
    await settle();
    expectList([]);
    await settle();
  });

  afterEach(() => http.verify());

  it('shows the empty state when the employee has no documents', () => {
    expect(element().textContent).toContain('No documents yet');
  });

  it('rejects a file over 2 MB, shows why and keeps Upload disabled', async () => {
    await chooseFile(new File([new Uint8Array(3 * MB)], 'big.pdf', { type: 'application/pdf' }));

    expect(element().textContent).toContain('big.pdf');
    expect(element().textContent).toContain('2 MB');
    expect(uploadButton().disabled).toBe(true);
  });

  it('rejects an unsupported file type', async () => {
    await chooseFile(new File(['x'], 'photo.png', { type: 'image/png' }));
    expect(element().textContent).toContain('Only PDF, DOC or DOCX');
    expect(uploadButton().disabled).toBe(true);
  });

  it('lets the user remove the selection before uploading', async () => {
    await chooseFile(new File(['hello'], 'cv.pdf', { type: 'application/pdf' }));
    expect(uploadButton().disabled).toBe(false);

    Array.from(element().querySelectorAll('button'))
      .find((b) => b.textContent?.trim() === 'Remove')!
      .click();
    await settle();

    expect(element().textContent).toContain('No file selected');
    expect(uploadButton().disabled).toBe(true);
  });

  it('submits metadata only, then reports success and refreshes the list', async () => {
    await chooseFile(new File(['hello world'], 'cv.pdf', { type: 'application/pdf' }));
    uploadButton().click();

    const post = http.expectOne((r) => r.method === 'POST' && r.url === `${BASE}/documents`);
    expect(post.request.body).toMatchObject({
      employeeId: 101,
      fileName: 'cv.pdf',
      fileSize: 11,
      mimeType: 'application/pdf',
    });
    expect(typeof post.request.body.uploadedAt).toBe('string');
    expect(post.request.body).not.toHaveProperty('file');

    post.flush({ ...post.request.body, id: 1 });
    await settle();

    expect(element().textContent).toContain('“cv.pdf” was added');
    expect(element().textContent).toContain('No file selected');
    expectList([{ ...post.request.body, id: 1 }]);
    await settle();
    expect(element().textContent).toContain('cv.pdf');
  });

  it('keeps the selection and shows an error when the upload fails', async () => {
    await chooseFile(new File(['hello'], 'cv.pdf', { type: 'application/pdf' }));
    uploadButton().click();

    http
      .expectOne((r) => r.method === 'POST')
      .flush('fail', { status: 500, statusText: 'Server Error' });
    await settle();

    expect(element().textContent).toContain('Upload failed');
    expect(element().textContent).toContain('cv.pdf');
    expect(uploadButton().disabled).toBe(false); // can retry
  });

  it('deletes a document only after confirmation', async () => {
    const existing: EmployeeDocument = {
      id: 7,
      employeeId: 101,
      fileName: 'old.docx',
      fileSize: 2048,
      mimeType: 'application/msword',
      uploadedAt: '2026-09-01T10:00:00.000Z',
    };
    fixture.componentInstance['reload']();
    expectList([existing]);
    await settle();

    const deleteButton = () =>
      Array.from(element().querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Delete'),
      )!;
    deleteButton().click();
    await settle();
    http.expectNone(`${BASE}/documents/7`); // first click only asks for confirmation
    expect(element().textContent).toContain('Delete this document?');

    deleteButton().click(); // the confirm button
    http.expectOne({ method: 'DELETE', url: `${BASE}/documents/7` }).flush({});
    await settle();

    expect(element().textContent).toContain('“old.docx” was deleted');
    expectList([]);
  });
});
