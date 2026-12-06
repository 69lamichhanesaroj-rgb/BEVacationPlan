import { useState } from "react";
import type { CalendarDay, Employee, WorkSchedule } from "@/Types";
import { CalendarDayModal } from "@/components/Admin/CalendarDayModal";
import { ScheduleModal } from "@/components/Admin/ScheduleModal";

type Props = {
    employees: Employee[];
    calendarDays: CalendarDay[];
    schedules: WorkSchedule[];
    onSaved: () => void;
};

export function AdminCalendarSchedules({ employees, calendarDays, schedules, onSaved }: Props) {
    const [showDayModal, setShowDayModal] = useState(false);
    const [dayFor, setDayFor] = useState<CalendarDay | null>(null);
    const [scheduleFor, setScheduleFor] = useState<Employee | null>(null);

    function addDay() {
        setDayFor(null);
        setShowDayModal(true);
    }

    function editDay(day: CalendarDay) {
        setDayFor(day);
        setShowDayModal(true);
    }

    return (
        <>
            <div className="section-head">
                <div>
                    <h3>Calendar</h3>
                    <p className="hint">Danish public holidays and company days. These days cost 0 hours.</p>
                </div>
                <button className="btn btn-outline" onClick={addDay}>Add calendar day</button>
            </div>

            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Date</th>
                        <th>Name</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {calendarDays.map((day) => (
                        <tr key={day.id}>
                            <td>{day.date}</td>
                            <td>{day.name}</td>
                            <td>
                                <button className="btn btn-outline btn-sm" onClick={() => editDay(day)}>
                                    Edit
                                </button>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            <div className="section-head">
                <div>
                    <h3>Work schedules</h3>
                    <p className="hint">Hours per weekday. A new schedule applies from its effective date. Week 6 is deducted using the schedule at taking time.</p>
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
                        <th>Sat</th>
                        <th>Sun</th>
                        <th>Effective from</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {employees.map((employee) => {
                        const schedule = schedules.find((s) => s.employeeId === employee.user.id);
                        return (
                            <tr key={employee.user.id}>
                                <td>{employee.user.username}</td>
                                <td>{schedule ? schedule.monday : "—"}</td>
                                <td>{schedule ? schedule.tuesday : "—"}</td>
                                <td>{schedule ? schedule.wednesday : "—"}</td>
                                <td>{schedule ? schedule.thursday : "—"}</td>
                                <td>{schedule ? schedule.friday : "—"}</td>
                                <td>{schedule ? schedule.saturday : "—"}</td>
                                <td>{schedule ? schedule.sunday : "—"}</td>
                                <td>{schedule ? schedule.effectiveFrom : "—"}</td>
                                <td>
                                    <button className="btn btn-outline btn-sm" onClick={() => setScheduleFor(employee)}>
                                        {schedule ? "New version" : "Create"}
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                    </tbody>
                </table>
            </div>

            {showDayModal && (
                <CalendarDayModal day={dayFor} onClose={() => setShowDayModal(false)} onSaved={onSaved} />
            )}
            {scheduleFor && (
                <ScheduleModal
                    employee={scheduleFor}
                    schedule={schedules.find((s) => s.employeeId === scheduleFor.user.id)}
                    onClose={() => setScheduleFor(null)}
                    onSaved={onSaved}
                />
            )}
        </>
    );
}
