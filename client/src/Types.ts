import type {
    BalanceLineDto,
    EmployeeDto,
    HolidayRequestDto,
    HolidayRuleDto,
    NonWorkingDayDto,
    TransferRequestDto,
    WorkDayDto,
} from "@/api/Api";

export type Role = "employee" | "accountant" | "admin";
export interface User { id: string; email: string; role: Role }

export type Account = "Week15" | "Week6";

export function accountName(account: string): string {
    return account === "Week15" ? "Weeks 1–5" : "Week 6";
}

// "CancellationRequested" = the employee asked to cancel an approved holiday, waiting for the accountant.
export type RequestStatus = "Pending" | "Approved" | "Rejected" | "Withdrawn" | "CancellationRequested" | "Cancelled";

export type HolidayRequest = HolidayRequestDto;

export type TransferRequest = TransferRequestDto;

// Someone who is away, shown next to the calendar. A HolidayRequest also has this shape.
export interface Absence {
    employeeName: string;
    startDate: string;
    endDate: string;
    status: string;
}

// An employee with their balance today, shown on the accountant pages
export type EmployeeWithBalances = EmployeeDto & { balances: BalanceLineDto[] };

// A holiday rule, e.g. key "Week6.Enabled" with value "true"
export type Parameter = HolidayRuleDto;

// A public holiday or company day
export type CalendarDay = NonWorkingDayDto;

// Working hours for one weekday in a form, e.g. from "08:00" to "15:30". Empty strings mean a day off.
export interface WorkDay {
    from: string;
    to: string;
}

export function workDayText(day: WorkDayDto | undefined): string {
    if (!day || !day.from || !day.to) return "Off";
    return `${day.from}–${day.to}`;
}

// Form days (Monday to Friday) -> what the backend wants (weekday 1-5, null = day off)
export function toWorkDayDtos(days: WorkDay[]): WorkDayDto[] {
    return days.map((day, index) => ({
        weekday: index + 1,
        from: day.from === "" ? null : day.from,
        to: day.to === "" ? null : day.to,
    }));
}

// What the backend sends -> form days
export function toWorkDays(days: WorkDayDto[]): WorkDay[] {
    return days.map((day) => ({ from: day.from ?? "", to: day.to ?? "" }));
}

// Rules can only start on the 1st of a month, so this is the default date when changing them
export function firstOfNextMonth(): string {
    const now = new Date();
    const year = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
    const month = (now.getMonth() + 1) % 12 + 1;
    return `${year}-${String(month).padStart(2, "0")}-01`;
}

// A new work schedule must start on a Monday, so this is the default date for it
export function nextMonday(): string {
    const date = new Date();
    const daysToMonday = (8 - date.getDay()) % 7 || 7; // getDay(): Sunday = 0, Monday = 1 ...
    date.setDate(date.getDate() + daysToMonday);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}
