import { InjectionToken } from '@angular/core';

/** Base URL of the JSON Server mock API (see `npm run api`). */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => 'http://localhost:3000',
});
