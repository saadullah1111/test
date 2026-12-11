import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../api/api.config';
import { Attendance } from '../models';
import { toArray } from '../utils/number.utils';

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** GET /attendance */
  getAll(): Observable<Attendance[]> {
    return this.http.get<Attendance[]>(`${this.baseUrl}/attendance`).pipe(map(toArray));
  }

  /** GET /attendance?employeeId=:id */
  getByEmployee(employeeId: number): Observable<Attendance[]> {
    const params = new HttpParams().set('employeeId', employeeId);
    return this.http.get<Attendance[]>(`${this.baseUrl}/attendance`, { params }).pipe(map(toArray));
  }
}
