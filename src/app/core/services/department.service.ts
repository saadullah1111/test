import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { API_BASE_URL } from '../api/api.config';
import { Department } from '../models';
import { toArray } from '../utils/number.utils';

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /**
   * Departments almost never change during a session and several screens need the labels,
   * so one request is shared and replayed. `shareReplay` resets on error, so a failed
   * attempt is retried by the next subscriber instead of being cached forever.
   */
  
  private readonly departments$ = this.http
    .get<Department[]>(`${this.baseUrl}/departments`)
    .pipe(map(toArray), shareReplay({ bufferSize: 1, refCount: false }));

  /** GET /departments (cached) */
  getAll(): Observable<Department[]> {
    return this.departments$;
  }
}
