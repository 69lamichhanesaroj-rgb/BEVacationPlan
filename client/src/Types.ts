export type Role = "employee" | "accountant" | "admin";
export interface User { id: number; email: string; username: string; role: Role }

export type Account = "weeks1_5" | "week6";

export function accountName(account: Account): string {
    return account === "weeks1_5" ? "Weeks 1–5" : "Week 6";
}

export interface Balance {
    account: Account;
    remainingHours: number;
    remainingDays: number;
    expiry: string;
    description: string;
}

// "cancelling" = the employee asked to cancel an approved holiday, waiting for the accountant.
export type RequestStatus = "pending" | "approved" | "rejected" | "cancelling" | "cancelled";

export interface HolidayRequest {
    id: number;
    employeeId: number;
    account: Account;
    from: string;
    to: string;
    workdays: number;
    hours: number;
    status: RequestStatus;
    comment: string;
}

// A holiday shown in the shared calendar, so everyone can see who is away.
export interface Absence {
    requestId: number;
    employeeName: string;
    from: string;
    to: string;
    status: RequestStatus;
}

export interface TransferRequest {
    id: number;
    employeeId: number;
    account: Account;
    hours: number;
    status: "pending" | "approved" | "rejected";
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
