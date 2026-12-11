import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../api/api.config';
import { Performance } from '../models';
import { toArray } from '../utils/number.utils';

@Injectable({ providedIn: 'root' })
export class PerformanceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** GET /performance – every record, used by the dashboard, listing and comparison. */
  getAll(): Observable<Performance[]> {
    return this.http.get<Performance[]>(`${this.baseUrl}/performance`).pipe(map(toArray));
  }

  /** GET /performance?employeeId=:id */
  getByEmployee(employeeId: number): Observable<Performance[]> {
    const params = new HttpParams().set('employeeId', employeeId);
    return this.http
      .get<Performance[]>(`${this.baseUrl}/performance`, { params })
      .pipe(map(toArray));
  }
}
