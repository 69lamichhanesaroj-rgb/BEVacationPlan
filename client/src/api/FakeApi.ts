import type {
    User,
    Balance,
    HolidayRequest,
    RequestStatus,
    Absence,
    TransferRequest,
    Account,
    ObstacleType,
    Employee,
    EmployeeInput,
    Parameter,
    Preset,
    CalendarDay,
    WorkSchedule,
    WorkScheduleInput,
    WorkDay,
    HistoryEntry,
} from "@/Types";

const users: User[] = [
    { id: 1, email: 'user@ex.dk', username: 'user', role: 'employee' },
    { id: 2, email: 'accountant@ex.dk', username: 'accountant', role: 'accountant' },
    { id: 3, email: 'admin@ex.dk', username: 'admin', role: 'admin' },
];

const passwords: Record<number, string> = {
    1: "user123",
    2: "accountant123",
    3: "admin123",
};

const currentUser = users[0]!;

export async function login (email: string, password: string) : Promise<User>
{
    const found = users.find((u) => u.email === email);
    if (found && passwords[found.id] === password) {
        return found;
    }
    else {
        throw new Error("Wrong email or password");
    }
}

const wait = () => new Promise((r) => setTimeout(r, 300));

function todayIso(): string {
    return new Date().toISOString().slice(0, 10);
}

let calendarDays: CalendarDay[] = [
    { id: 1, date: "2026-12-24", name: "Christmas Eve" },
    { id: 2, date: "2026-12-25", name: "Christmas Day" },
    { id: 3, date: "2026-12-31", name: "New Year's Eve" },
];
let nextCalendarDayId = 4;

let history: HistoryEntry[] = [
    { id: 1, date: "2026-01-01", text: "Work schedules created." },
];
let nextHistoryId = 2;

function addHistory(text: string) {
    history.push({ id: nextHistoryId++, date: todayIso(), text });
}

function hoursFor(date: Date): number {
    const d = date.getDay();
    if (d === 0 || d === 6) return 0;
    if (d === 5) return 7;
    return 7.5;
}

function isHoliday(s: string): boolean {
    return calendarDays.some((d) => d.date === s);
}

export function costOfRange(from: string, to: string): { workdays: number; hours: number } {
    let workdays = 0;
    let hours = 0;
    const cur = new Date(from);
    const end = new Date(to);
    while (cur <= end) {
        const s = cur.toISOString().slice(0, 10);
        if (!isHoliday(s)) {
            const h = hoursFor(cur);
            if (h > 0) {
                workdays += 1;
                hours += h;
            }
        }
        cur.setDate(cur.getDate() + 1);
    }
    return { workdays, hours };
}

function makeBalances(weeks1_5Hours: number, week6Hours: number): Balance[] {
    return [
        {
            account: "weeks1_5",
            remainingHours: weeks1_5Hours,
            remainingDays: Math.round((weeks1_5Hours / 7.4) * 10) / 10,
            expiry: "31 Dec",
            description: "5th week transferable by written agreement ≤ 31 Dec, weeks 1–4 → Feriefond",
        },
        {
            account: "week6",
            remainingHours: week6Hours,
            remainingDays: Math.round((week6Hours / 7.4) * 10) / 10,
            expiry: "30 Apr",
            description: "Transferable ≤ 30 Sep, otherwise payout next salary",
        },
    ];
}

function makeEmployee(user: User, weeks1_5Hours: number, week6Hours: number, obstacle: string): Employee {
    return {
        user,
        balances: makeBalances(weeks1_5Hours, week6Hours),
        obstacle,
        startDate: "2022-01-01",
        endDate: "",
    };
}

const employees: Employee[] = [
    makeEmployee(users[0]!, 96.5, 22, ""),
    makeEmployee({ id: 4, email: "maja@ex.dk", username: "maja", role: "employee" }, 37, 0, "Illness at period end"),
    makeEmployee({ id: 5, email: "lars@ex.dk", username: "lars", role: "employee" }, 148, 14.8, ""),
    makeEmployee({ id: 6, email: "sofie@ex.dk", username: "sofie", role: "employee" }, 60, 7.4, "Parental leave"),
];
let nextEmployeeId = 7;

let requests: HolidayRequest[] = [
    { id: 1, employeeId: 1, account: "weeks1_5", from: "2026-07-06", to: "2026-07-10", workdays: 5, hours: 37, status: "approved", comment: "" },
    { id: 7, employeeId: 1, account: "weeks1_5", from: "2027-02-15", to: "2027-02-19", workdays: 5, hours: 37, status: "approved", comment: "" },
    { id: 2, employeeId: 1, account: "week6", from: "2026-08-03", to: "2026-08-04", workdays: 2, hours: 15, status: "pending", comment: "" },
    { id: 3, employeeId: 4, account: "weeks1_5", from: "2026-12-21", to: "2026-12-23", workdays: 3, hours: 22.5, status: "pending", comment: "" },
    { id: 4, employeeId: 5, account: "week6", from: "2027-04-01", to: "2027-04-02", workdays: 2, hours: 15, status: "approved", comment: "Approved" },
    { id: 5, employeeId: 6, account: "weeks1_5", from: "2027-06-14", to: "2027-06-25", workdays: 10, hours: 75, status: "pending", comment: "" },
    { id: 6, employeeId: 1, account: "weeks1_5", from: "2026-10-12", to: "2026-10-16", workdays: 5, hours: 37, status: "rejected", comment: "Too many staff away" },
];
let nextRequestId = 8;

let transfers: TransferRequest[] = [
    { id: 1, employeeId: 5, account: "weeks1_5", hours: 37, status: "pending", comment: "" },
];
let nextTransferId = 2;

let parameters: Parameter[] = [
    { id: 1, key: "weeks1_5_days", name: "Weeks 1–5: days earned per month", value: "2.08", effectiveFrom: "2020-09-01" },
    { id: 2, key: "weeks1_5_period", name: "Weeks 1–5: earning / usage period", value: "1 Sep–31 Aug / 1 Sep–31 Dec following year", effectiveFrom: "2020-09-01" },
    { id: 3, key: "main_holiday", name: "Main holiday: length and window", value: "15 consecutive days, 1 May–30 Sep", effectiveFrom: "2020-09-01" },
    { id: 4, key: "notice", name: "Notice: main / other holiday", value: "3 months / 1 month", effectiveFrom: "2020-09-01" },
    { id: 5, key: "week6_enabled", name: "6th week enabled", value: "Yes", effectiveFrom: "2020-01-01" },
    { id: 6, key: "week6_hours", name: "Week 6: hours earned per month (full time)", value: "3.083", effectiveFrom: "2020-01-01" },
    { id: 7, key: "week6_period", name: "Week 6: earning / usage period", value: "1 Jan–31 Dec / 1 May–30 Apr", effectiveFrom: "2020-01-01" },
    { id: 9, key: "request_unit", name: "Request unit", value: "Whole days", effectiveFrom: "2020-09-01" },
    { id: 13, key: "transfer_deadlines", name: "Transfer deadlines", value: "31 Dec (5th week), 30 Sep (week 6)", effectiveFrom: "2020-09-01" },
];
let nextParameterId = 15;

function latestParameters(): Parameter[] {
    const today = todayIso();
    const result: Parameter[] = [];
    for (const parameter of parameters) {
        if (parameter.effectiveFrom > today) continue;
        const current = result.find((p) => p.key === parameter.key);
        if (!current) {
            result.push(parameter);
        } else if (parameter.effectiveFrom >= current.effectiveFrom) {
            result.splice(result.indexOf(current), 1, parameter);
        }
    }
    return result;
}

const presets: Preset[] = [];

function standardWeek(): WorkDay[] {
    return [
        { from: "08:00", to: "15:30" },
        { from: "08:00", to: "15:30" },
        { from: "08:00", to: "15:30" },
        { from: "08:00", to: "15:30" },
        { from: "08:00", to: "15:00" },
    ];
}

const schedules: WorkSchedule[] = employees.map((employee, index) => ({
    id: index + 1,
    employeeId: employee.user.id,
    effectiveFrom: "2026-01-01",
    days: standardWeek(),
}));
let nextScheduleId = 5;

// Balances on a given date. The fake API just adds the monthly accrual for every month until that date.
export async function getMyBalances(date: string): Promise<Balance[]> {
    await wait();
    const today = new Date(todayIso());
    const target = new Date(date);
    let months = (target.getFullYear() - today.getFullYear()) * 12 + target.getMonth() - today.getMonth();
    if (months < 0) months = 0;

    const now = employees[0]!.balances;
    const weeks1_5 = now[0]!.remainingHours + months * 2.08 * 7.4;
    const week6 = now[1]!.remainingHours + months * 3.083;
    return makeBalances(Math.round(weeks1_5 * 100) / 100, Math.round(week6 * 100) / 100);
}

export async function getMyRequests(): Promise<HolidayRequest[]> {
    await wait();
    return requests.filter((r) => r.employeeId === currentUser.id);
}

export async function getEmployees(): Promise<Employee[]> {
    await wait();
    return [...employees];
}

export async function getRequests(): Promise<HolidayRequest[]> {
    await wait();
    return [...requests];
}

export async function getAbsences(): Promise<Absence[]> {
    await wait();
    const result: Absence[] = [];
    for (const request of requests) {
        if (request.status === "rejected" || request.status === "cancelled") continue;
        const employee = employees.find((e) => e.user.id === request.employeeId);
        result.push({
            requestId: request.id,
            employeeName: employee ? employee.user.username : "Unknown",
            from: request.from,
            to: request.to,
            status: request.status,
        });
    }
    return result;
}

export async function getHolidays(): Promise<string[]> {
    await wait();
    return calendarDays.map((d) => d.date);
}

export async function getParameters(): Promise<Parameter[]> {
    await wait();
    return latestParameters();
}

export async function saveParameter(key: string, value: string, effectiveFrom: string): Promise<void> {
    await wait();
    const parameter = parameters.find((p) => p.key === key);
    if (!parameter) return;
    parameters.push({ id: nextParameterId++, key, name: parameter.name, value, effectiveFrom });
    addHistory(`Parameter "${parameter.name}" changed to "${value}" from ${effectiveFrom}.`);
}

export async function getPresets(): Promise<Preset[]> {
    await wait();
    return [...presets];
}

export async function applyPreset(_id: number): Promise<void> {
    await wait();
}

export async function getCalendarDays(): Promise<CalendarDay[]> {
    await wait();
    return [...calendarDays];
}

export async function createCalendarDay(date: string, name: string): Promise<void> {
    await wait();
    calendarDays.push({ id: nextCalendarDayId++, date, name });
    addHistory(`Calendar day "${name}" (${date}) added.`);
}

export async function updateCalendarDay(id: number, date: string, name: string): Promise<void> {
    await wait();
    const day = calendarDays.find((d) => d.id === id);
    if (!day) return;
    const oldName = day.name;
    day.date = date;
    day.name = name;
    addHistory(`Calendar day "${oldName}" changed to "${name}" (${date}).`);
}

// All schedules, oldest first, so the full history is kept.
export async function getSchedules(): Promise<WorkSchedule[]> {
    await wait();
    return [...schedules].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
}

export async function createSchedule(input: WorkScheduleInput): Promise<void> {
    await wait();
    schedules.push({ id: nextScheduleId++, ...input });
    const employee = employees.find((e) => e.user.id === input.employeeId);
    addHistory(`Work schedule for ${employee ? employee.user.username : "employee"} updated from ${input.effectiveFrom}.`);
}

export async function getHistory(): Promise<HistoryEntry[]> {
    await wait();
    return [...history].reverse();
}

export async function createEmployee(input: EmployeeInput, days: WorkDay[]): Promise<void> {
    await wait();
    const id = nextEmployeeId++;
    employees.push({
        user: { id, email: input.email, username: input.name, role: "employee" },
        balances: makeBalances(0, 0),
        obstacle: "",
        startDate: input.startDate,
        endDate: input.endDate,
    });
    schedules.push({ id: nextScheduleId++, employeeId: id, effectiveFrom: input.startDate, days });
    addHistory(`Employee "${input.name}" created.`);
}

export async function updateEmployee(id: number, input: EmployeeInput): Promise<void> {
    await wait();
    const employee = employees.find((e) => e.user.id === id);
    if (!employee) return;
    employee.user.username = input.name;
    employee.user.email = input.email;
    employee.startDate = input.startDate;
    employee.endDate = input.endDate;
    addHistory(`Employee "${input.name}" updated.`);
}

export async function createRequest(account: HolidayRequest["account"], from: string, to: string): Promise<HolidayRequest> {
    await wait();
    const { workdays, hours } = costOfRange(from, to);
    const r: HolidayRequest = { id: nextRequestId++, employeeId: currentUser.id, account, from, to, workdays, hours, status: "pending", comment: "" };
    requests.push(r);
    addHistory(`${currentUser.username} created a request for ${from}–${to}.`);
    return r;
}

// A pending request has not been approved yet, so the employee can withdraw it directly.
export async function withdrawRequest(id: number): Promise<void> {
    await wait();
    const request = requests.find((r) => r.id === id);
    if (request && request.status === "pending") {
        request.status = "cancelled";
        addHistory(`${currentUser.username} withdrew request ${id}.`);
    }
}

export async function requestCancellation(id: number): Promise<void> {
    await wait();
    const request = requests.find((r) => r.id === id);
    if (request) {
        request.status = "cancelling";
        addHistory(`${currentUser.username} asked to cancel request ${id}.`);
    }
}

export async function updateRequest(id: number, status: RequestStatus, comment: string): Promise<void> {
    await wait();
    const request = requests.find((r) => r.id === id);
    if (request) {
        request.status = status;
        request.comment = comment;
        addHistory(`Request ${id} ${status}.`);
    }
}

export async function reportObstacle(requestId: number, _type: ObstacleType, _from: string, _to: string, _docRef: string): Promise<void> {
    await wait();
    const r = requests.find((x) => x.id === requestId);
    if (!r) throw new Error("Request not found");
    r.comment = "Obstacle reported";
    addHistory(`Obstacle reported for request ${requestId}.`);
}

export async function getMyTransfers(): Promise<TransferRequest[]> {
    await wait();
    return transfers.filter((t) => t.employeeId === currentUser.id);
}

export async function getTransfers(): Promise<TransferRequest[]> {
    await wait();
    return [...transfers];
}

export async function createTransfer(account: Account, hours: number): Promise<void> {
    await wait();
    transfers.push({ id: nextTransferId++, employeeId: currentUser.id, account, hours, status: "pending", comment: "" });
    addHistory(`${currentUser.username} asked to transfer ${hours}h to the next period.`);
}

export async function updateTransfer(id: number, status: "approved" | "rejected", comment: string): Promise<void> {
    await wait();
    const transfer = transfers.find((t) => t.id === id);
    if (transfer) {
        transfer.status = status;
        transfer.comment = comment;
        addHistory(`Transfer request ${id} ${status}.`);
    }
}
