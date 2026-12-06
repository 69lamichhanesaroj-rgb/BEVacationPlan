import { useState } from "react";
import { workDayText, type Employee, type WorkDay, type WorkSchedule } from "@/Types";
import { createSchedule } from "@/api/FakeApi";
import { ScheduleFields } from "@/components/Admin/ScheduleFields";

// history = all schedules of this employee, oldest first
type Props = { employee: Employee; history: WorkSchedule[]; onClose: () => void; onSaved: () => void };

export function ScheduleModal({ employee, history, onClose, onSaved }: Props) {
    const last = history[history.length - 1];
    const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
    const [days, setDays] = useState<WorkDay[]>(last ? last.days : []);
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (effectiveFrom === "") {
            setError("An effective date is required.");
            return;
        }
        await createSchedule({ employeeId: employee.user.id, effectiveFrom, days });
        onSaved();
        onClose();
    }

    return (
        <div className="modal">
            <div className="modal-box wide">
                <h3>Work schedule — {employee.user.username}</h3>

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
                            <tr key={schedule.id}>
                                <td>{schedule.effectiveFrom}</td>
                                {schedule.days.map((day, index) => (
                                    <td key={index}>{workDayText(day)}</td>
                                ))}
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>

                <p>Add a new version. It applies from its effective date and earlier schedules are kept. Leave a day empty for a day off.</p>
                <ScheduleFields days={days} onChange={setDays} />
                <label>
                    Effective from
                    <input type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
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
