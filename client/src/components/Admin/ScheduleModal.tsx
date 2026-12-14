import { useState } from "react";
import { nextMonday, toWorkDayDtos, toWorkDays, workDayText, type WorkDay } from "@/Types";
import type { EmployeeDto, WorkScheduleDto } from "@/api/Api";
import { api, errorMessage } from "@/api/client";
import { ScheduleFields } from "@/components/Admin/ScheduleFields";

// history = all schedules of this employee, oldest first
type Props = { employee: EmployeeDto; history: WorkScheduleDto[]; onClose: () => void; onSaved: () => void };

export function ScheduleModal({ employee, history, onClose, onSaved }: Props) {
    const last = history[history.length - 1];
    const [validFrom, setValidFrom] = useState(nextMonday());
    const [days, setDays] = useState<WorkDay[]>(last ? toWorkDays(last.days) : []);
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (validFrom === "") {
            setError("An effective date is required.");
            return;
        }
        try {
            await api.employeeAddSchedule(employee.id, { validFrom, days: toWorkDayDtos(days) });
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box wide">
                <h3>Work schedule — {employee.fullName}</h3>

                <div className="table-wrap">
                    <table className="table">
                        <thead>
                        <tr>
                            <th>From date</th>
                            <th>Mon</th>
                            <th>Tue</th>
                            <th>Wed</th>
                            <th>Thu</th>
                            <th>Fri</th>
                        </tr>
                        </thead>
                        <tbody>
                        {history.map((schedule) => (
                            <tr key={schedule.validFrom}>
                                <td>{schedule.validFrom}</td>
                                {schedule.days.map((day) => (
                                    <td key={day.weekday}>{workDayText(day)}</td>
                                ))}
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>

                <p>Add a new version. It applies from its effective date (a Monday) and earlier schedules are kept. Leave a day empty for a day off.</p>
                <ScheduleFields days={days} onChange={setDays} />
                <label>
                    Effective from
                    <input type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />
                </label>
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={save}>Save</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
