import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../api/api.config';
import { EmployeeDocument, NewEmployeeDocument } from '../models';
import { toArray } from '../utils/number.utils';

/**
 * Document *metadata* only. JSON Server cannot store binary files, so "uploading" saves
 * file name, size, MIME type and date – the file itself stays in the browser.
 */
@Injectable({ providedIn: 'root' })
export class DocumentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** GET /documents?employeeId=:id */
  getByEmployee(employeeId: number): Observable<EmployeeDocument[]> {
    const params = new HttpParams().set('employeeId', employeeId);
    return this.http
      .get<EmployeeDocument[]>(`${this.baseUrl}/documents`, { params })
      .pipe(map(toArray));
  }

  /** POST /documents */
  create(document: NewEmployeeDocument): Observable<EmployeeDocument> {
    return this.http.post<EmployeeDocument>(`${this.baseUrl}/documents`, document);
  }

  /** DELETE /documents/:id */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/documents/${id}`);
  }
}
