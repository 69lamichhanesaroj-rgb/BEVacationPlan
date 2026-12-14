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

