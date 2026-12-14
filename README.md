# BE Vaccation - Holiday Management System
Group: BE Group | Semester: 3rd

A web application for managing employee holiday at Business Esbjerg. It keeps a holiday ledger for every employee, calculates what each holiday request costs in hours, and lets an accountant approve or reject requests. The rules follow the Danish Holiday Act (Ferieloven), with an optional sixth holiday week.

- **Backend:** ASP.NET (.NET 10), LinqToDB, SQLite, JWT authentication
- **Frontend:** React 19 + TypeScript, served by Bun
- **Repository:** https://github.com/69lamichhanesaroj-rgb/BEVacationPlan


## Contents
 
1. [Deployed system](#1-deployed-system)
2. [Current state of the project](#2-current-state-of-the-project)
3. [Authorization: who can access what](#3-authorization-who-can-access-what)
4. [Security](#4-security)
5. [What the system does](#5-what-the-system-does)
6. [Architecture and technology](#6-architecture-and-technology)
7. [Getting started](#7-getting-started)
8. [Testing strategy](#8-testing-strategy)
9. [Project management](#9-project-management)
10. [Sustainability](#10-sustainability)
11. [Further work](#11-further-work)
12. [AI disclosure](#12-ai-disclosure)
13. [References](#13-references)
 
---
 
## 1. Deployed system
  API (Swagger UI)  `http://localhost:5251/swagger/index.html`
  Client app `http://localhost:3000/login`
  
## 2. Current state of the project


  
 ## 3. Authorization: who can access what
 
### Roles
 
| Role (in the token) | In User Interface | Who |
|---|---|---|
| `employee` | Employee | Staff with an employee profile |
| `accountant` | Accountant | Staff who handles account. Only one exists ! |
| `systemowner` | Admin | Owner of the system. Only one exists. |

 
 ## 4. Security
 
- **Passwords:** Argon2id with 32 MiB memory, 4 iterations, parallelism 1, a random 16-byte salt per user and a 32-byte hash. Only hash and salt are stored. Verification uses constant-time comparison.
  <img width="677" height="302" alt="image" src="https://github.com/user-attachments/assets/a9eecce5-f816-4a50-8ce7-057bad1e106c" />

- **Login:** `POST /api/Auth/login` returns a JWT (HS256) that lasts 15 minutes. The API validates signature, issuer, audience and lifetime, with no clock skew, and reads the role claim.
- **CORS:** only the origin in `Cors:Origin` may call the API from a browser.
- **Startup check:** the app refuses to start if `Jwt:Key` is shorter than 32 bytes.
- **Expired sessions:** the client checks the token expiry when it starts and returns to the login page instead of using a dead token.

## 5. What the system does
 
### Features
 
**Employee:** balance for any chosen date (a future date includes months not yet earned), holiday request with a live preview (cost per day, hours available before and after, problems), withdraw a pending request, holiday calendar.
 
**Accountant:** overview of all employees with available hours on both accounts, list of all requests (pending first), calendar of who is away.
 
**System owner:** create and deactivate employees, change holiday rules with an effective date (old values are never overwritten), apply a preset (*Ferieloven (Minimum)* or *Ferieloven + 6. ferieuge*), import Danish public holidays (Nager.Date API) and add company days.
 
### Business rules implemented in the backend
 
- **Two accounts per employee:** `Week15` (weeks 1-5, the Holiday Act) and `Week6` (the sixth week, by agreement).
- **Monthly accrual:** holiday is earned per finished month. Defaults: 2.08 days/month for weeks 1-5 and 3.08 hours/month for week 6 (for a 37-hour week), scaled by the employee's weekly hours. A part month is calculated per calendar day.
- **Request cost:** every working day in the period costs that day's scheduled hours. Weekends, public holidays, company days and days off cost nothing (see known bug 1).
- **Checks on every request:** no start in the past, at most 1 year ahead, no overlap with another pending or approved request, not before the hire date or after the end date.
- **Pending requests reserve hours**, so the same hours cannot be promised twice.
- **Debt:** weeks 1-5 may go into debt of up to 1 week (rule `Debt.MaxWeeks`). The balance on 31 August must not be negative.
- **Week 6** hours can first be used from 1 May the year after they were earned.
- **Expiry:** unused hours expire and are settled automatically as *paid out* or *forfeited* (to the holiday fund).
- **Transfer** of unused holiday to the next period is disabled by default (`Transfer.Enabled`) and needs a written agreement reference.


## 6. Architecture and technology
 
```
 Browser (React, Bun, :3000)
        |  HTTP + JSON, Authorization: Bearer <JWT>
        v
 API  (server/API)      Controllers: take the request, call a service, choose the HTTP status
        |
        v
 Service (server/Service)   Business logic, rules, DTOs, security, seed data
        |
        v
 Infra (server/Infra)       Entities + AppDataConnection (LinqToDB) -> SQLite file holiday.db
```
 
| Layer | Technology |
|---|---|
| Runtime | .NET 10, ASP.NET Core controllers |
| Data access | LinqToDB 6.5 with SQLite |
| Authentication | JWT bearer (`Microsoft.AspNetCore.Authentication.JwtBearer`) |
| Password hashing | Argon2id (`Konscious.Security.Cryptography.Argon2`) |
| API documentation | NSwag (`/swagger`) |
| Frontend | React 19, TypeScript, `react-router`, `react-day-picker`, Bun |
| API client | Generated from the swagger file with `swagger-typescript-api` |
| External API | Nager.Date (Danish public holidays) |
 
### Design decisions
 
| Decision | Why |
|---|---|
| **Ledger** (rows are only inserted, never updated or deleted) | The balance can be explained and audited. A cancelled holiday adds a *Restored* row instead of deleting the *Taken* row. |
| **Hours stored as integer hundredths** | No floating-point rounding errors. 15.39 h is stored as 1539. |
| **Rules with an effective date** | A new value applies from a date and never rewrites history. |
| **Work schedules with `ValidFrom` (always a Monday)** | Past hours are calculated with the schedule that was valid then. |
| **Unique indexes in SQLite** | The database refuses duplicates (one accrual per month, one login per email) even if the code has a bug. |
| **Transactions** | A ledger entry and the new request status are saved together or not at all. |
| **Event log per request** | Every submit, approval, rejection and cancellation is recorded with who and when. |
| **Controllers without logic** | All rules are in the services, so they are easy to find and test. |
 
### Project structure
 
BEVacationPlan/
server/ API/        Program.cs, controllers, appsettings


server/ Service/    LedgerService, HolidayRequestService, TransferService, HolidayRuleService, NonWorkingDayService, EmployeeService, CalendarService, 
Security/ DemoData/


server/ Infra/      Entities and AppDataConnection (LinqToDB)


client/src/
    api/        Generated Api.ts, client.ts (token handling), FakeApi.ts
   and pages/      Employee/, Accountant/, Admin/, loginPage.tsx


### Database tables
`Roles`, `Users`, `Employees`, `WorkScheduleDays`, `HolidayRules`, `NonWorkingDays`, `LedgerEntries`, `HolidayRequests`, `HolidayRequestEvents`, `TransferRequests`.

## 7. Getting started
 
Requirements: [.NET 10 SDK](https://dotnet.microsoft.com/download) and [Bun](https://bun.sh/).
 
```powershell
# API  ->  http://localhost:5251  (Swagger: http://localhost:5251/swagger)
cd server\API
dotnet run
 
# Client  ->  http://localhost:3000   (second terminal)
cd client
bun install
bun run dev
 
# Regenerate the TypeScript API client (the API must be running)
bun run api
```
 
On first start the API creates `holiday.db`, all tables and indexes, and the seed data. To reset everything, stop the API and delete `server/API/holiday.db`.
 
| Setting (`server/API/appsettings.json`) | Meaning |
|---|---|
| `ConnectionStrings:Default` | SQLite file, default `Data Source=holiday.db` |
| `Cors:Origin` | Address of the client, default `http://localhost:3000` |
| `Jwt:Key` | Signing key, at least 32 characters (development value in `appsettings.Development.json`) |
| `Jwt:ExpiryMinutes` | Token lifetime, default 15 mins |
 
The API address `http://localhost:5251` is set in `client/src/api/client.ts`.
 
### Demo accounts (created by the seed)
 
| Role | Email | Password |
|---|---|---|
| System owner | `owner@businessesbjerg.com` | `owner123` |
| Accountant | `accountant@businessesbjerg.com` | `accountant123` |
| Employee | `employee@businessesbjerg.com` | `employee123` |
 
The demo employee was hired on 2025-01-06 and works Monday-Thursday 08:00-15:30 and Friday 08:00-15:00 (37 h/week). A new database has **no public holidays**: log in as the system owner and use **Calendar -> Import public holidays** for each year.


## 8. Testing strategy

## 9. Project management



GitHub Project board progression:
 
|  | Screenshot |
|---|---|
| Halfway | <img width="722" height="439" alt="Projectboard1" src="https://github.com/user-attachments/assets/9b7bf09f-10da-4cb6-8e0a-8c59a1beaa1f" /> |
| End | * <img width="390" height="494" alt="Projectboard2" src="https://github.com/user-attachments/assets/faddbcfe-d347-4173-b1d6-37d3a1b33c63" /> |
 
Branches were used per feature (`Basic-Code (It includes project formation and codes that can be used from our last project, which includes password hashing,login authentication,etc)`, `Role-SystemOwner`, `GlobalRulesAndPresets`, `DanishCalenderAPI`, `HolidayRequest`, `Expired-login`) and merged into `master` with pull requests.


## 10. Sustainability
 
| | Lighthouse |
|---|---|
| Before |  <img width="590" height="407" alt="before1" src="https://github.com/user-attachments/assets/dda4b66e-3690-423b-99ce-c2d2ac81321e" />  <img width="569" height="335" alt="before2" src="https://github.com/user-attachments/assets/a79739da-5dd4-4744-a095-7234501f5aaf" /> 
 |
| After | **[FILL IN with after images from lighthouse]**  |
 
What was changed between the two runs: **[FILL IN]** (for example: fewer font weights, smaller bundle, no unneeded requests, caching).


## 11. Further work
 
Things not done, but would be done with more time:


## 12. AI disclosure
We used claude (claude.ai), Anthropic for Brainstromming, debugging, code review.
We made changes to our codes as per the claude's suggestion too. For example, 
In `client/src/api/client.ts`, Claude suggested the token expiry check (`isExpired`) and the 401 handling.
In `client/src/pages/*/*Main.tsx` Claude suggested the `.catch(...)` on the initial `load()`.


### AI used for feedback
 
Claude reviewed the whole project on request ("find bugs in this project") and produced a list of bugs and weaknesses.
<img width="256" height="414" alt="bugslist" src="https://github.com/user-attachments/assets/ad57d83a-e9a1-48b2-a8e6-afb14e02b26e" />

### AI used for brainstorming

## 13. References
 
Anthropic. (2026). Claude (Sonnet 5.5) [Large language model]. https://claude.ai
 
Nager.Date. (n.d.). Public holidays API. https://date.nager.at/
 
