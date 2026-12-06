import { useState } from "react";
import { workDayText, type Employee, type WorkSchedule } from "@/Types";
import { ScheduleModal } from "@/components/Admin/ScheduleModal";

// schedules = all versions for all employees, oldest first
type Props = { employees: Employee[]; schedules: WorkSchedule[]; onSaved: () => void };

export function AdminSchedules({ employees, schedules, onSaved }: Props) {
    const [scheduleFor, setScheduleFor] = useState<Employee | null>(null);
    const today = new Date().toISOString().slice(0, 10);

    function historyFor(employee: Employee): WorkSchedule[] {
        return schedules.filter((s) => s.employeeId === employee.user.id);
    }

    // The schedule in use today is the newest one that has already started.
    function currentFor(employee: Employee): WorkSchedule | undefined {
        const started = historyFor(employee).filter((s) => s.effectiveFrom <= today);
        return started[started.length - 1];
    }

    return (
        <>
            <div className="section-head">
                <div>
                    <h3>Work schedules</h3>
                    <p className="hint">Working hours Monday to Friday. A new schedule applies from its effective date. Earlier schedules are kept.</p>
                </div>
            </div>

            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Employee</th>
                        <th>Mon</th>
                        <th>Tue</th>
                        <th>Wed</th>
                        <th>Thu</th>
                        <th>Fri</th>
                        <th>Effective from</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {employees.map((employee) => {
                        const schedule = currentFor(employee);
                        return (
                            <tr key={employee.user.id}>
                                <td>{employee.user.username}</td>
                                <td>{workDayText(schedule?.days[0])}</td>
                                <td>{workDayText(schedule?.days[1])}</td>
                                <td>{workDayText(schedule?.days[2])}</td>
                                <td>{workDayText(schedule?.days[3])}</td>
                                <td>{workDayText(schedule?.days[4])}</td>
                                <td>{schedule ? schedule.effectiveFrom : "—"}</td>
                                <td>
                                    <button className="btn btn-outline btn-sm" onClick={() => setScheduleFor(employee)}>
                                        History / new version
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                    </tbody>
                </table>
            </div>

            {scheduleFor && (
                <ScheduleModal
                    employee={scheduleFor}
                    history={historyFor(scheduleFor)}
                    onClose={() => setScheduleFor(null)}
                    onSaved={onSaved}
                />
            )}
        </>
    );
}
