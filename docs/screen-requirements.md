# CIP Study Abroad & Immigration Experts — Screen Requirements Specification

> Internal product & QA specification covering all 13 mandatory dimensions for every screen, widget, modal, and drawer. Not rendered in the student-facing UI.

---

## 1. Central Dashboard (`/`)
1. **Purpose:** Provide an at-a-glance command center connecting Programme Matcher, PR Pathway Simulator, Education Loan Calculator, Student Profile completeness, and Counselling appointments.
2. **User:** All roles (Student sees own data; Counsellor/Admin see assigned/active student context via demo role/student context).
3. **User Flow:** Default landing route `/`. Links out to `/programme-matcher/*`, `/pr-simulator/*`, `/education-loan/*`, `/profile`, `/consultations`. Browser back returns to `/`.
4. **Input:** Interactive chart filter dimension (`Country`, `Study level`, `Eligibility`, `Match range`, `Tuition range`); card action buttons; `Find Programme` / `Book Consultation` CTAs.
5. **Data Source:** Live derived selectors over `CIPStore` (`studentProfile`, `matchResults`, `shortlist`, `savedSimulations`, `savedCalculations`, `consultations`, `masterData`). Zero hardcoded KPIs.
6. **Actions:** Clicking KPI cards routes to respective filtered views; clicking a `Programme Match Analytics` bar routes to `/programme-matcher/matches` pre-filtered by that bar; `Recommended Programmes` supports View/Shortlist/Compare; `Shortlisted Universities` supports View/Compare/Remove/Check PR/Calculate Loan; `Upcoming Counselling` supports Book/Reschedule/Cancel/Join; `Education Funding Progress` opens Edit Calculation; `PR Pathway Summary` runs/views/compares scenarios.
7. **Business Logic:** KPI values recompute whenever profile, shortlist, simulations, calculations, or master data change. Funding % handles `totalCost === 0` safely and caps visual gauge at 100% while surfacing surplus separately.
8. **Validations:** Prevents navigation to deleted/archived records; shows fallback CTA (`Run Simulation`, `Calculate Funding`) when no saved record exists.
9. **Output:** Real-time KPIs, interactive analytics bars, funding gauge, and pathway card.
10. **Dependencies:** All 3 core modules + Profile + Consultations + Master Data.
11. **Exceptions:** Empty shortlist, zero matches, missing simulation/calculation, or offline/API error states show actionable empty/error states without breaking layout.
12. **Permissions:** Role-gated actions (e.g., Counsellor note/review actions vs Student own-data actions).
13. **Acceptance Criteria:** Zero hardcoded numbers; every card/bar/button navigates or mutates real store state and reflects changes immediately.

---

## 2. Central Student Profile (`/profile`)
1. **Purpose:** Single source of truth supplying personal, academic, language, work experience, study preference, and financial data to all three core modules.
2. **User:** Student (edit own), Counsellors/Admin (role-scoped view/review).
3. **User Flow:** Entered via Sidebar (`My Profile`), Sidebar bottom `Complete Profile` CTA, Top Bar profile menu, or cross-module prompts.
4. **Input:** 7-step wizard: (1) Personal Info, (2) Academic Info (multiple records), (3) Language Proficiency (dynamic fields per test), (4) Work Experience (multiple records, currently working toggle), (5) Study Preferences, (6) Financial Info, (7) Review & Save.
5. **Data Source:** `Country Master`, `Qualification Master`, `Language Test Master`, `Language Score Rules`, `Study Level Master`, `Intake Master`, `Currency Master`, `University Master`, `Programme Master`, `Subject Category Master`.
6. **Actions:** `Save Draft`, `Save & Continue`, `Previous`, `Next`, `Edit Section` from Review step, `Add/Remove Academic Record`, `Add/Remove Work Record`.
7. **Business Logic:** Overlap-free total work experience calculation (merges overlapping date intervals); automatic age from DOB; automatic profile completion % and missing-item list; saving triggers match recalculation and flags affected saved PR simulations & loan calculations as `Requires Recalculation`.
8. **Validations:** Valid email, valid mobile, no future DOB, obtained marks <= max marks, valid grading scale values, test-specific score bounds (e.g. IELTS 0–9 in 0.5 steps, TOEFL 0–120, PTE 10–90), start <= end date, duplicate academic/employment/language record prevention, unsaved changes navigation warning.
9. **Output:** Updated `studentProfile`, completion %, missing items list, notifications for outdated downstream records.
10. **Dependencies:** Sidebar completion widget, Dashboard KPIs, Programme Matcher defaults, PR Simulator inputs, Loan Calculator funds.
11. **Exceptions:** Invalid step fields block `Save & Continue` with inline field-level error + recovery hint; partial exploration allowed on individual modules using minimum required inputs.
12. **Permissions:** Student edits own profile; Counsellors can review & add notes; Admin respects sensitive-data access policy.
13. **Acceptance Criteria:** Saving profile updates completion %, refreshes matches, and flags affected PR/loan records without overwriting user-saved scenarios.

---

## 3. AI Programme Matcher (`/programme-matcher/find`, `/matches`, `/[id]`, `/compare`, `/shortlist`)
1. **Purpose:** Match student profile and temporary/saved preferences against programmes with transparent eligibility checks and configurable weighted compatibility.
2. **User:** Student, Education Counsellor, Admin.
3. **User Flow:** Find Programmes (5-step wizard) -> Matched Programmes (grid/list + filters/sort) -> Programme Details (8 tabs) / Compare (up to 3) / My Shortlist -> transfers to PR Simulator or Loan Calculator or Consultation Booking.
4. **Input:** Search wizard fields (country, province, city, study level, subject category, programme, university, qualification, score, grading system, language test/scores, work exp, backlogs, gap, intake, max tuition, currency, scholarship, duration) + `Update My Profile` opt-in; filters & sort; shortlist personal notes.
5. **Data Source:** `Programme Master`, `University Master`, `Country/Province/City Masters`, `Tuition Fee Master`, `Living Expense Master`, `Scholarship Master`, `Intake Master`, `Language Score Rules`, `Academic Eligibility Master`, `Exchange Rate Master`.
6. **Actions:** Run Search, Toggle Grid/List, Filter, Sort, Shortlist/Remove, Add to Compare (max 3), View Details, Check PR Pathway, Calculate Loan, Request Counselling, Show Differences Only.
7. **Business Logic:** Evaluates mandatory eligibility first (`Meets listed requirements`, `Requirements not met`, `Additional information required`, `Requires counsellor review`). Computes weighted compatibility score (Academic 30%, Language 20%, Budget 20%, Preference 15%, Experience 10%, Intake 5%) with transparent breakdown. Failed mandatory requirement is never masked by high score. Admission probability displays `Admission Estimate Unavailable` unless backed by a validated model.
8. **Validations:** Max 3 programmes in comparison; prevent duplicate shortlist entries; positive budget; expired intake detection.
9. **Output:** Filtered/sorted match list with explanation, comparison table with diff highlights, shortlist with notes.
10. **Dependencies:** Dashboard KPIs & analytics chart, PR Simulator auto-population, Loan Calculator auto-population, Consultation modal attachment.
11. **Exceptions:** Empty search results show guidance to relax filters; missing fee/exchange rate flags item cleanly.
12. **Permissions:** Student shortlists/compares/notes; Education Counsellor can recommend programmes & add notes.
13. **Acceptance Criteria:** Profile or filter edits immediately recalculate results; shortlisting updates Dashboard; PR/Loan buttons prefill exact programme IDs.

---

## 4. Study-to-PR Pathway Simulator (`/pr-simulator/new`, `/results`, `/compare`, `/saved`)
1. **Purpose:** Illustrate how study choices, post-study work opportunities, and profile factors relate to potential immigration pathways (Canada supported demo; configurable architecture for others).
2. **User:** Student, Immigration Counsellor, Admin.
3. **User Flow:** New Simulation (6-step form, auto-populated from Profile or selected Programme) -> Simulation Results (7-stage interactive timeline + score breakdown) -> Compare Scenarios (up to 3) / Saved Scenarios (manage, recalculate, export).
4. **Input:** Personal/spouse info, education details, language scores, foreign & Canadian work experience, PNP/family/additional factors, scenario name.
5. **Data Source:** `Immigration Rules Master`, `CRS Rules Master` (versioned demo rules), `Country/Province/University/Programme Masters`, `Student Profile`.
6. **Actions:** Save Scenario, Duplicate, Rename, Recalculate, Delete, Open Timeline Stage Drawer, Compare up to 3, One-Assumption Recalculate, Download Printable/PDF Report, Consult Immigration Expert.
7. **Business Logic:** Versioned rules service separates official-style demo criteria from unverified assumptions. Supported destination (`Canada`) calculates illustrative CRS points breakdown + missing data + 7-stage pathway timeline. Unsupported destinations display `Calculation Unavailable` and guidance. Profile edits mark affected saved scenarios as `Requires Recalculation` without overwriting them.
8. **Validations:** Prevent duplicate scenario names on save/rename, validate age/dates/language bounds, prevent misleading score when mandatory fields are missing.
9. **Output:** Saved scenario records, timeline stage detail drawer, diff comparison matrix, printable report.
10. **Dependencies:** Dashboard CRS card & PR Summary card, Notifications on outdated rules/profile edits, Consultation modal.
11. **Exceptions:** Missing rules version or unsupported country returns structured `Calculation Unavailable` notice with clear disclaimer.
12. **Permissions:** Student manages own scenarios; Immigration Counsellor reviews, adds recommendations, flags missing info.
13. **Acceptance Criteria:** Programme transfer auto-populates province/level/duration; changing assumptions updates CRS and timeline; export produces complete scenario report.

---

## 5. Education Loan Readiness Calculator (`/education-loan/calculator`, `/results`, `/readiness`, `/lenders`, `/saved`)
1. **Purpose:** Normalise education expenses across currencies and frequencies, compute funding gap, model reducing-balance & zero-interest EMIs with moratorium options, track document readiness, and compare demo lenders.
2. **User:** Student, Financial Counsellor, Admin.
3. **User Flow:** Calculator (5-step form, auto-populated from Programme Matcher & Profile) -> Results (charts + EMI amortisation schedule) -> Readiness Checklist / Compare Lenders (max 3) / Saved Calculations -> Set as Dashboard Calculation / Export Report / Request Financial Consultation.
4. **Input:** Programme info, structured + custom expense rows (amount, currency, frequency: One-time/Monthly/Semester/Annual, period count), available funds, loan parameters (principal, rate, tenure, moratorium, moratorium interest mode, processing fee, co-applicant, collateral).
5. **Data Source:** `Programme Master`, `Tuition Fee Master`, `Living Expense Master`, `Scholarship Master`, `Currency Master`, `Exchange Rate Master`, `Lender Master`, `Loan Scheme Master`, `Document Requirement Master`.
6. **Actions:** Add/Remove Custom Expense, Calculate, Toggle Amortisation View, Compare Lenders (up to 3), Save/Duplicate/Rename/Delete Calculation, Set as Dashboard Calculation, Download Report, Request Financial Consultation.
7. **Business Logic:** Normalises all items to selected currency and full study period (one-time counted once). Funding Gap = `max(0, TotalCost - AvailableFunds)`. Funding % = `AvailableFunds / TotalCost * 100` (safe zero division; gauge capped at 100%, surplus shown separately). Standard EMI = `P * r * (1+r)^n / ((1+r)^n - 1)` and `P / n` when `r === 0`. Final schedule row adjusts rounding to zero out closing balance. Readiness % reflects information/document completeness only (not loan approval probability).
8. **Validations:** Reject negative expenses/funds/rates, reject zero/negative tenure, require valid exchange rate, prevent duplicate calculation names.
9. **Output:** Cost donut, funding gauge, principal vs interest chart, yearly/monthly repayment chart, full amortisation schedule, readiness checklist, lender comparison table.
10. **Dependencies:** Dashboard Funding Gap card & Education Funding Progress gauge, Notifications on exchange rate/tuition updates, Consultation modal.
11. **Exceptions:** Zero cost, zero interest, missing exchange rate, and surplus funding (>100%) all compute cleanly without `NaN`/`Infinity`.
12. **Permissions:** Student manages own calculations; Financial Counsellor reviews and adds funding notes.
13. **Acceptance Criteria:** Editing expenses/tenure/rate updates totals and amortisation schedule immediately; setting dashboard calculation updates Dashboard live.

---

## 6. Supporting Screens & Modals (`/consultations`, `/notifications`, `/settings`, `/help`, `/admin/master-data`)
1. **Consultations (`/consultations` + Booking Modal):** Book/reschedule/cancel/join appointments across Programme, Immigration, and Education Loan Counselling; prevents double-booked slots and attaches related module records automatically.
2. **Notifications (`/notifications` + Top Bar Tray):** Surfaces profile-update recalculation alerts, shortlist/deadline alerts, consultation changes, and master-data rule updates; filter, mark read, dismiss, navigate to exact record.
3. **Global Search (Top Bar Modal/Dropdown):** Debounced search across universities, programmes, shortlist, saved simulations, and saved loan calculations with grouped results and direct deep-linking.
4. **Settings (`/settings`):** Theme, accent colour, preferred currency, date format, timezone, notification toggles, dashboard layout reset, and confirmed `Reset Demo Data`.
5. **Help & Support (`/help`):** Searchable FAQs & contextual guides for all 3 core modules.
6. **Admin Master Data Management (`/admin/master-data`):** Admin-only CRUD, search, filter, pagination, activate/deactivate for all 25 master entities, with dependency checks blocking deletion of referenced records.
