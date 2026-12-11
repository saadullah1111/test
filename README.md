# Employee Performance Management System

An Angular application for an admin / manager to search employees, review performance and
attendance, compare two employees and manage employee document records. Built for the
Angular Developer Technical Assessment against a JSON Server mock API.

- **Angular 22**, standalone components, strict TypeScript and strict templates
- **Tailwind CSS v4** for styling, **Chart.js** (via `ng2-charts`) for charts
- **RxJS** for all data flow, **Reactive Forms** for every form
- **Vitest** (the Angular CLI default) for unit tests

## Getting started

Requirements: Node.js `^22.22.3`, `^24.15.0` or newer, and npm.

```bash
npm install

npm run dev        # starts the mock API (port 3000) and the app (port 4200) together
```

or in two terminals:

```bash
npm run api        # JSON Server  → http://localhost:3000
npm start          # Angular app  → http://localhost:4200
```

| Command           | What it does                                |
| ----------------- | ------------------------------------------- |
| `npm start`       | Dev server on http://localhost:4200         |
| `npm run api`     | JSON Server watching `db.json` on port 3000 |
| `npm run dev`     | Both of the above in parallel               |
| `npm test`        | Unit tests in watch mode                    |
| `npm run test:ci` | Unit tests once (use this in CI)            |
| `npm run build`   | Production build into `dist/`               |

If the API runs somewhere else, change the default of the `API_BASE_URL` injection token in
`src/app/core/api/api.config.ts` (or provide the token in `app.config.ts`).

### Mock API

`db.json` is the supplied data set. JSON Server **writes changes back to this file**, so
uploading or deleting a document modifies `db.json`. To reset it, run
`git checkout db.json`.

| Resource                                               | Used for                                             |
| ------------------------------------------------------ | ---------------------------------------------------- |
| `GET /employees`                                       | Listing, dashboard, comparison                       |
| `GET /employees/:id`                                   | Report header (part of the parallel call)            |
| `GET /performance` · `GET /performance?employeeId=:id` | Latest scores (all) · report history (one)           |
| `GET /attendance` · `GET /attendance?employeeId=:id`   | Low-attendance list, comparison (all) · report (one) |
| `GET /tasks?employeeId=:id`                            | Report task panel (loaded independently)             |
| `GET /departments`                                     | Filter options and labels (cached)                   |
| `GET /documents?employeeId=:id`                        | Document list                                        |
| `POST /documents` · `DELETE /documents/:id`            | Document metadata create / delete                    |

## Features

| Screen             | Route                   | Highlights                                                                                                                                                                             |
| ------------------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard          | `/dashboard`            | Total / active employees, average score, top performer, employees per department, plus two watch lists (score below 60, attendance below 75%). All figures are computed from API data. |
| Employee list      | `/employees`            | Search (name, code, id), department / status / score-range filters, sorting by name and score, pagination with page size, "No records found" state with **Reset filters**.             |
| Performance report | `/employees/:id/report` | Profile, latest-month figures, month-over-month change, line chart, monthly table, independent task panel, document manager.                                                           |
| Compare            | `/compare`              | Two different employees side by side, better value highlighted per metric, shared trend chart.                                                                                         |

Every screen has explicit loading, empty and error states; errors offer a retry.
The layout works from phone to desktop (tables scroll horizontally, columns drop away on
small screens).

## Architecture

```
src/app
├── core/                    framework-light, shared by every feature
│   ├── api/                 API_BASE_URL token
│   ├── models/              Employee, Department, Performance, Attendance, Task, EmployeeDocument (+ view models)
│   ├── services/            one HTTP service per resource + ReportService (orchestration)
│   ├── state/               LoadState<T> helpers, WorkforceStore (shared, cached data)
│   ├── utils/               pure business logic – the "TypeScript challenges" live here (+ specs)
│   └── testing/             fixture builders for specs
├── shared/                  presentation-only building blocks
│   ├── ui/                  loading / error / empty states, pagination, badges, score chart
│   └── pipes/               month label, signed number, file size (formatting only)
└── features/                one folder per screen, lazy-loaded
    ├── dashboard/  employees/  report/  documents/  compare/  not-found/
```

Principles:

- **Components do not calculate.** Each page maps API data into a view model with a pure
  function (`dashboard.view.ts`, `report.view.ts`, `compare.view.ts`,
  `employee-list.utils.ts`). Templates only display values, so nothing in `*.html` computes
  scores, averages or comparisons.
- **Services own HTTP**, components never touch `HttpClient`.
- **`LoadState<T>`** (`loading | success | error`) is the one shape every async view uses,
  with `toLoadState()` / `mapLoadState()` operators, so every screen handles all three states
  the same way.

## RxJS and performance decisions

- **Parallel report calls** – `ReportService.loadCore()` uses `forkJoin` for employee,
  performance and attendance. They start together, the report renders only after all three
  succeed, and if any fails the page shows one error with **Try again** (no partial data).
  A unit test proves all three requests are in flight before any response arrives.
- **Independent tasks** – `watchTasks()` is a separate stream started alongside the core
  request. A tasks failure only affects the tasks panel (with its own retry).
- **No stale data** – both streams use `switchMap`. Changing employee (or retrying) unsubscribes
  from the previous request, which cancels it, so a slow response for employee A can never
  replace employee B's report. Covered by a test that checks the old requests are cancelled.
- **No duplicate requests** – `WorkforceStore` loads employees, departments, performance and
  attendance once (`forkJoin` + `shareReplay`) and shares them between the dashboard, the list
  and the comparison page. `DepartmentService` caches departments with `shareReplay` as well.
  Filtering, sorting, paging and choosing employees to compare all happen locally with no HTTP.
- **Debounced search** – the search box is debounced (300 ms) with `distinctUntilChanged`.
  Filtering is local, so it never triggers an API call.
- **Filters survive navigation** – `EmployeeListState` keeps search / filters / sort / page.
  Changing one filter never touches another; only the page index returns to the first page.
- **OnPush everywhere** – every component is `ChangeDetectionStrategy.OnPush`; data reaches
  templates through the `async` pipe, signals and immutable view models, so views re-render only
  when inputs or emissions change.
- **Subscriptions** – `async` pipe in templates; `takeUntilDestroyed` for the few manual
  subscriptions (form controls, upload, delete).
- **Lazy loading** – every page is a lazy route, and Chart.js is registered at route level for
  the two chart screens only, keeping it out of the initial bundle.

## TypeScript logic challenges

All in `src/app/core/utils/`, pure and covered by tests.

| #   | Requirement                                       | Function                                                                                                                |
| --- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 1   | Highest performer (latest record per employee)    | `findTopPerformer`                                                                                                      |
| 2   | Average latest score, ignoring invalid            | `calculateAverageLatestScore`                                                                                           |
| 3   | Latest score below 60                             | `getLowPerformers`                                                                                                      |
| 4   | Attendance below 75%                              | `getLowAttendanceEmployees`                                                                                             |
| 5   | Employees per department                          | `groupByDepartment`                                                                                                     |
| 6   | Sort by score / name without mutation             | `sortEmployees`                                                                                                         |
| 7   | Month-over-month change (safe for 0)              | `calculateScoreChange`                                                                                                  |
| 8   | Completed / pending task totals                   | `summarizeTasks`                                                                                                        |
| 9   | Defensive handling of null / missing / odd values | `toArray`, `toFiniteNumber`, `normalizeScore`, `normalizePerformance`, `normalizeAttendance` – used by all of the above |

## Assumptions and business rules

1. **A valid score is a number in (0, 100].** A score of `0` is treated as "no activity
   recorded", not as a real result. The supplied data has one such record (Zain Abbas, 2026-09,
   inactive, 0 attendance). Such a record is shown as "—", left out of averages, top-performer,
   and the below-60 list, and shown as a gap in charts. All of its other metrics (tasks, late
   submissions) are treated as _not recorded_ rather than 0.
2. **"Latest" means the greatest `yyyy-MM` month**, regardless of array order.
3. **Month-over-month compares the latest month with the calendar month directly before it.**
   If that month is missing or has no valid score, the UI says so instead of silently comparing
   against an older month. A previous score of 0 gives the point difference but no percentage.
4. **Dashboard and statuses** – "Active employees" counts `Active` only. Performance figures
   (average, top performer, watch lists) cover everyone except `Inactive` employees, so people
   on leave are still assessed. Total employees and department counts include everyone, with the
   active count shown next to the department total when it differs.
5. **Tasks** – on the report, _pending_ means status `Pending`; `In Progress` is counted
   separately. The comparison screen uses the monthly performance record
   (`tasksCompleted` / `tasksPending` / `lateSubmissions`) of each employee's latest month, which
   is the data that sits next to the score.
6. **Comparison fairness** – missing values are never treated as 0. If either side has no
   value for a metric, nobody is highlighted for that row. Equal values are not highlighted.
   Pending tasks and late submissions are "lower is better".
7. **Score range filter** – below 60, 60–79, 80 and above. Employees without a valid score
   only appear under "Any score".
8. **Attendance** uses the latest attendance record. The stored percentage is used when it is
   within 0–100; otherwise it is derived from present / working days.
9. **Document "upload" stores metadata only** (file name, employee id, size, MIME type, upload
   date). JSON Server cannot store binary files, so the file itself is never saved or
   downloadable. A real backend would receive the file with `multipart/form-data`. Allowed
   types are PDF, DOC and DOCX up to 2 MB; the extension and (when the browser provides one) the
   MIME type must agree.
10. The `Document` interface is named `EmployeeDocument` so it does not shadow the DOM
    `Document` type.
11. The performance chart axis is fixed to 0–100 so small month-to-month changes are not
    exaggerated.

## Testing

`npm run test:ci` runs 80+ tests:

- **Business logic** – every challenge function including boundaries (59 / 60, 74 / 75),
  empty / null input, ties, no-mutation checks, and the supplied `db.json`.
- **Services** – `ReportService` with `HttpTestingController`: parallel requests, fail-fast,
  retry, stale-response cancellation, independent tasks, invalid ids.
- **State** – `EmployeeListState`: filters stay independent, page reset rules.
- **Component** – `EmployeeDocuments`: file validation, remove selection, metadata-only upload,
  success / failure feedback, confirm-before-delete.
