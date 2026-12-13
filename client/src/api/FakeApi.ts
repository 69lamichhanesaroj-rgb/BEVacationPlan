import type {
    Account,
    Employee,
    HistoryEntry,
    HolidayRequest,
    ObstacleType,
    RequestStatus,
    TransferRequest,
    WorkDay,
    WorkSchedule,
    WorkScheduleInput,
} from "@/Types";

// Fake data for the features the backend does not have yet (see docs/issues/Backend issues to create.md).
// Remove each part when its endpoint exists:
//   getAbsences                                  -> "Colleagues' absences"
//   getMyTransfers, getTransfers, createTransfer,
//   updateTransfer                               -> "Transfer to next holiday year"
//   updateRequest, requestCancellation           -> "Holiday request review"
//   reportObstacle                               -> "Obstacle during holiday"
//   getEmployees, getSchedules, createSchedule   -> "Employee and work schedule management"
//   getHistory                                   -> "Change log"

const wait = () => new Promise((r) => setTimeout(r, 300));

const notAvailable = "Not available yet, the backend does not support this.";

function todayIso(): string {
    return new Date().toISOString().slice(0, 10);
}

let history: HistoryEntry[] = [
    { id: "1", date: "2026-01-01", text: "Work schedules created." },
];
let nextHistoryId = 2;

function addHistory(text: string) {
    history.push({ id: String(nextHistoryId++), date: todayIso(), text });
}

const employees: Employee[] = [
    { id: "1", name: "user" },
    { id: "4", name: "maja" },
    { id: "5", name: "lars" },
    { id: "6", name: "sofie" },
];

// Colleagues' holidays, shown in the employee calendar
const requests: HolidayRequest[] = [
    { id: "3", employeeId: "4", employeeName: "maja", account: "Week15", startDate: "2026-12-21", endDate: "2026-12-23", hours: 22.5, status: "Pending", comment: "", createdAtUtc: "2026-01-01T00:00:00Z" },
    { id: "4", employeeId: "5", employeeName: "lars", account: "Week6", startDate: "2027-04-01", endDate: "2027-04-02", hours: 15, status: "Approved", comment: "Approved", createdAtUtc: "2026-01-01T00:00:00Z" },
    { id: "5", employeeId: "6", employeeName: "sofie", account: "Week15", startDate: "2027-06-14", endDate: "2027-06-25", hours: 75, status: "Pending", comment: "", createdAtUtc: "2026-01-01T00:00:00Z" },
];

let transfers: TransferRequest[] = [
    { id: "1", employeeId: "5", employeeName: "lars", account: "Week15", hours: 37, status: "Pending", comment: "" },
];
let nextTransferId = 2;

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
    id: String(index + 1),
    employeeId: employee.id,
    effectiveFrom: "2026-01-01",
    days: standardWeek(),
}));
let nextScheduleId = 5;

export async function getAbsences(): Promise<HolidayRequest[]> {
    await wait();
    return requests.filter((r) => r.status === "Pending" || r.status === "Approved" || r.status === "Cancelling");
}

export async function getEmployees(): Promise<Employee[]> {
    await wait();
    return [...employees];
}

// All schedules, oldest first, so the full history is kept.
export async function getSchedules(): Promise<WorkSchedule[]> {
    await wait();
    return [...schedules].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
}

export async function createSchedule(input: WorkScheduleInput): Promise<void> {
    await wait();
    schedules.push({ id: String(nextScheduleId++), ...input });
    const employee = employees.find((e) => e.id === input.employeeId);
    addHistory(`Work schedule for ${employee ? employee.name : "employee"} updated from ${input.effectiveFrom}.`);
}

export async function getHistory(): Promise<HistoryEntry[]> {
    await wait();
    return [...history].reverse();
}

// These work on real requests, which the fake data can't change
export async function requestCancellation(_id: string): Promise<void> {
    throw new Error(notAvailable);
}

export async function updateRequest(_id: string, _status: RequestStatus, _comment: string): Promise<void> {
    throw new Error(notAvailable);
}

export async function reportObstacle(_requestId: string, _type: ObstacleType, _from: string, _to: string, _docRef: string): Promise<void> {
    throw new Error(notAvailable);
}

// The logged in employee is "user" (id 1) in the fake transfers
export async function getMyTransfers(): Promise<TransferRequest[]> {
    await wait();
    return transfers.filter((t) => t.employeeId === "1");
}

export async function getTransfers(): Promise<TransferRequest[]> {
    await wait();
    return [...transfers];
}

export async function createTransfer(account: Account, hours: number): Promise<void> {
    await wait();
    transfers.push({ id: String(nextTransferId++), employeeId: "1", employeeName: "user", account, hours, status: "Pending", comment: "" });
    addHistory(`user asked to transfer ${hours}h to the next period.`);
}

export async function updateTransfer(id: string, status: "Approved" | "Rejected", comment: string): Promise<void> {
    await wait();
    const transfer = transfers.find((t) => t.id === id);
    if (transfer) {
        transfer.status = status;
        transfer.comment = comment;
        addHistory(`Transfer request ${id} ${status}.`);
    }
}
