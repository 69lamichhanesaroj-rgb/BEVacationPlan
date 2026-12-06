import type { BalanceLineDto, EmployeeDto, HolidayRequestDto, HolidayRuleDto, NonWorkingDayDto } from "@/api/Api";

export type Role = "employee" | "accountant" | "admin";
export interface User { id: number; email: string; role: Role }

export type Account = "Week15" | "Week6";

export function accountName(account: string): string {
    return account === "Week15" ? "Weeks 1–5" : "Week 6";
}

// "Cancelling" = the employee asked to cancel an approved holiday, waiting for the accountant.
export type RequestStatus = "Pending" | "Approved" | "Rejected" | "Withdrawn" | "Cancelling" | "Cancelled";

export type HolidayRequest = HolidayRequestDto;

// An employee with their balance today, shown on the accountant pages
export type EmployeeWithBalances = EmployeeDto & { balances: BalanceLineDto[] };

// A holiday shown in the shared calendar, so everyone can see who is away.
export type Absence = HolidayRequest;

export interface TransferRequest {
    id: number;
    employeeId: number;
    employeeName: string;
    account: Account;
    hours: number;
    status: "Pending" | "Approved" | "Rejected";
    comment: string;
}

// A fake employee, only used by the work schedules until the backend has them
export interface Employee {
    id: number;
    name: string;
}

// A holiday rule, e.g. key "Week6.Enabled" with value "true"
export type Parameter = HolidayRuleDto;

// A public holiday or company day
export type CalendarDay = NonWorkingDayDto;

// Working hours for one weekday, e.g. from "08:00" to "15:30". Empty strings mean a day off.
export interface WorkDay {
    from: string;
    to: string;
}

export function workDayText(day: WorkDay | undefined): string {
    if (!day || day.from === "" || day.to === "") return "Off";
    return `${day.from}–${day.to}`;
}

export interface WorkSchedule {
    id: number;
    employeeId: number;
    effectiveFrom: string;
    days: WorkDay[]; // Monday to Friday
}

export interface WorkScheduleInput {
    employeeId: number;
    effectiveFrom: string;
    days: WorkDay[];
}

export interface HistoryEntry {
    id: number;
    date: string;
    text: string;
}

export type ObstacleType = "illness-before" | "illness-during" | "parental" | "strike" | "other";

// Rules can only start on the 1st of a month, so this is the default date when changing them
export function firstOfNextMonth(): string {
    const now = new Date();
    const year = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
    const month = (now.getMonth() + 1) % 12 + 1;
    return `${year}-${String(month).padStart(2, "0")}-01`;
}
