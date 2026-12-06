export type Role = "employee" | "accountant" | "admin";
export interface User { id: number; email: string; username: string; role: Role }

export type Account = "weeks1_5" | "week6";

export function accountName(account: Account): string {
    return account === "weeks1_5" ? "Weeks 1–5" : "Week 6";
}

export type ContractType = "salaried" | "student-intern";

export interface Balance {
    account: Account;
    remainingHours: number;
    remainingDays: number;
    expiry: string;
    description: string;
}

export interface HolidayRequest {
    id: number;
    employeeId: number;
    account: Account;
    from: string;
    to: string;
    workdays: number;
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
    fte: number;
    contractType: ContractType;
    retirement: boolean;
    leavingMarket: boolean;
    death: boolean;
}

export interface EmployeeInput {
    name: string;
    startDate: string;
    endDate: string;
    fte: number;
    contractType: ContractType;
    retirement: boolean;
    leavingMarket: boolean;
    death: boolean;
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

export interface WorkSchedule {
    id: number;
    employeeId: number;
    effectiveFrom: string;
    monday: number;
    tuesday: number;
    wednesday: number;
    thursday: number;
    friday: number;
    saturday: number;
    sunday: number;
}

export interface WorkScheduleInput {
    employeeId: number;
    effectiveFrom: string;
    monday: number;
    tuesday: number;
    wednesday: number;
    thursday: number;
    friday: number;
    saturday: number;
    sunday: number;
}

export interface HistoryEntry {
    id: number;
    date: string;
    text: string;
}

export type ObstacleType = "illness-before" | "illness-during" | "parental" | "strike" | "other";
