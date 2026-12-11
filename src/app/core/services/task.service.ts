import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../api/api.config';
import { Task } from '../models';
import { toArray } from '../utils/number.utils';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** GET /tasks?employeeId=:id */
  getByEmployee(employeeId: number): Observable<Task[]> {
    const params = new HttpParams().set('employeeId', employeeId);
    return this.http.get<Task[]>(`${this.baseUrl}/tasks`, { params }).pipe(map(toArray));
  }
}
