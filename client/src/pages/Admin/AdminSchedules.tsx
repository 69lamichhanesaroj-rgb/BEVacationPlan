import { useState } from "react";
import { workDayText } from "@/Types";
import type { EmployeeDto, WorkScheduleDto } from "@/api/Api";
import { ScheduleModal } from "@/components/Admin/ScheduleModal";

// schedules = all versions for all employees, oldest first
type Props = { employees: EmployeeDto[]; schedules: WorkScheduleDto[]; onSaved: () => void };

export function AdminSchedules({ employees, schedules, onSaved }: Props) {
    const [scheduleFor, setScheduleFor] = useState<EmployeeDto | null>(null);
    const today = new Date().toISOString().slice(0, 10);

    function historyFor(employee: EmployeeDto): WorkScheduleDto[] {
        return schedules.filter((s) => s.employeeId === employee.id);
    }

    function currentFor(employee: EmployeeDto): WorkScheduleDto | undefined {
        const started = historyFor(employee).filter((s) => s.validFrom <= today);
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
                            <tr key={employee.id}>
                                <td>{employee.fullName}</td>
                                <td>{workDayText(schedule?.days[0])}</td>
                                <td>{workDayText(schedule?.days[1])}</td>
                                <td>{workDayText(schedule?.days[2])}</td>
                                <td>{workDayText(schedule?.days[3])}</td>
                                <td>{workDayText(schedule?.days[4])}</td>
                                <td>{schedule ? schedule.validFrom : "—"}</td>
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
