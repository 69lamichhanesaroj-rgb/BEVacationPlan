import type {
    User,
    Balance,
    HolidayRequest,
    ObstacleType,
    Employee,
    EmployeeInput,
    Parameter,
    Preset,
    CalendarDay,
    WorkSchedule,
    WorkScheduleInput,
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
        fte: 100,
        contractType: "salaried",
        retirement: false,
        leavingMarket: false,
        death: false,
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
    { id: 2, employeeId: 1, account: "week6", from: "2026-08-03", to: "2026-08-04", workdays: 2, hours: 15, status: "pending", comment: "" },
    { id: 3, employeeId: 4, account: "weeks1_5", from: "2026-12-21", to: "2026-12-23", workdays: 3, hours: 22.5, status: "pending", comment: "" },
    { id: 4, employeeId: 5, account: "week6", from: "2027-04-01", to: "2027-04-02", workdays: 2, hours: 15, status: "approved", comment: "Approved" },
    { id: 5, employeeId: 6, account: "weeks1_5", from: "2027-06-14", to: "2027-06-25", workdays: 10, hours: 75, status: "pending", comment: "" },
    { id: 6, employeeId: 1, account: "weeks1_5", from: "2026-10-12", to: "2026-10-16", workdays: 5, hours: 37, status: "rejected", comment: "Too many staff away" },
];
let nextRequestId = 7;

let parameters: Parameter[] = [
    { id: 1, key: "weeks1_5_days", name: "Weeks 1–5: days earned per month", value: "2.08", effectiveFrom: "2020-09-01" },
    { id: 2, key: "weeks1_5_period", name: "Weeks 1–5: earning / usage period", value: "1 Sep–31 Aug / 1 Sep–31 Dec following year", effectiveFrom: "2020-09-01" },
    { id: 3, key: "main_holiday", name: "Main holiday: length and window", value: "15 consecutive days, 1 May–30 Sep", effectiveFrom: "2020-09-01" },
    { id: 4, key: "notice", name: "Notice: main / other holiday", value: "3 months / 1 month", effectiveFrom: "2020-09-01" },
    { id: 5, key: "week6_enabled", name: "6th week enabled", value: "Yes", effectiveFrom: "2020-01-01" },
    { id: 6, key: "week6_hours", name: "Week 6: hours earned per month (full time)", value: "3.083", effectiveFrom: "2020-01-01" },
    { id: 7, key: "week6_period", name: "Week 6: earning / usage period", value: "1 Jan–31 Dec / 1 May–30 Apr", effectiveFrom: "2020-01-01" },
    { id: 8, key: "work_schedule", name: "Work schedule (hours per weekday)", value: "Mon–Thu 7.5, Fri 7, Sat–Sun 0", effectiveFrom: "2020-01-01" },
    { id: 9, key: "request_unit", name: "Request unit", value: "Whole days", effectiveFrom: "2020-09-01" },
    { id: 13, key: "transfer_deadlines", name: "Transfer deadlines", value: "31 Dec (5th week), 30 Sep (week 6)", effectiveFrom: "2020-09-01" },
    { id: 14, key: "calendar", name: "Calendar of public holidays and company days", value: "Danish public holidays + company days (24/31 Dec)", effectiveFrom: "2020-01-01" },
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

const schedules: WorkSchedule[] = employees.map((employee, index) => ({
    id: index + 1,
    employeeId: employee.user.id,
    effectiveFrom: "2026-01-01",
    monday: 7.5,
    tuesday: 7.5,
    wednesday: 7.5,
    thursday: 7.5,
    friday: 7,
    saturday: 0,
    sunday: 0,
}));
let nextScheduleId = 5;

function latestSchedules(): WorkSchedule[] {
    const today = todayIso();
    const result: WorkSchedule[] = [];
    for (const schedule of schedules) {
        if (schedule.effectiveFrom > today) continue;
        const current = result.find((s) => s.employeeId === schedule.employeeId);
        if (!current) {
            result.push(schedule);
        } else if (schedule.effectiveFrom >= current.effectiveFrom) {
            result.splice(result.indexOf(current), 1, schedule);
        }
    }
    return result;
}

export async function getMyBalances(): Promise<Balance[]> {
    await wait();
    return [...employees[0]!.balances];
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

export async function getSchedules(): Promise<WorkSchedule[]> {
    await wait();
    return latestSchedules();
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

export async function createEmployee(input: EmployeeInput): Promise<void> {
    await wait();
    const id = nextEmployeeId++;
    const user: User = { id, email: `employee${id}@ex.dk`, username: input.name, role: "employee" };
    employees.push({
        user,
        balances: makeBalances(0, 0),
        obstacle: "",
        startDate: input.startDate,
        endDate: input.endDate,
        fte: input.fte,
        contractType: input.contractType,
        retirement: input.retirement,
        leavingMarket: input.leavingMarket,
        death: input.death,
    });
    addHistory(`Employee "${input.name}" created.`);
}

export async function updateEmployee(id: number, input: EmployeeInput): Promise<void> {
    await wait();
    const employee = employees.find((e) => e.user.id === id);
    if (!employee) return;
    employee.user.username = input.name;
    employee.startDate = input.startDate;
    employee.endDate = input.endDate;
    employee.fte = input.fte;
    employee.contractType = input.contractType;
    employee.retirement = input.retirement;
    employee.leavingMarket = input.leavingMarket;
    employee.death = input.death;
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

export async function updateRequest(id: number, status: "approved" | "rejected", comment: string): Promise<void> {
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
