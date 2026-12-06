import type { BalanceLineDto, EmployeeDto, HolidayRequestDto } from "@/api/Api";

export type Role = "employee" | "accountant" | "admin";
export interface User { id: number; email: string; username: string; role: Role }

export type Account = "Week15" | "Week6";

export function accountName(account: string): string {
    return account === "Week15" ? "Weeks 1–5" : "Week 6";
}

export interface Balance {
    account: Account;
    remainingHours: number;
    remainingDays: number;
    expiry: string;
    description: string;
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

export interface Employee {
    user: User;
    balances: Balance[];
    obstacle: string;
    startDate: string;
    endDate: string;
}

export interface EmployeeInput {
    name: string;
    email: string;
    startDate: string;
    endDate: string;
}

export interface Parameter {
    id: number;
    key: string;
    name: string;
    value: string;
    effectiveFrom: string;
}

export interface Preset {
    id: number;
    name: string;
    description: string;
}

export interface CalendarDay {
    id: number;
    date: string;
    name: string;
}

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
