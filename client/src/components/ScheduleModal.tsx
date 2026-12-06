import { useState } from "react";
import type { Employee, WorkSchedule } from "@/Types";
import { createSchedule } from "@/api/FakeApi";

type Props = { employee: Employee; schedule: WorkSchedule | undefined; onClose: () => void; onSaved: () => void };

export function ScheduleModal({ employee, schedule, onClose, onSaved }: Props) {
    const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
    const [monday, setMonday] = useState(schedule ? schedule.monday : 7.5);
    const [tuesday, setTuesday] = useState(schedule ? schedule.tuesday : 7.5);
    const [wednesday, setWednesday] = useState(schedule ? schedule.wednesday : 7.5);
    const [thursday, setThursday] = useState(schedule ? schedule.thursday : 7.5);
    const [friday, setFriday] = useState(schedule ? schedule.friday : 7);
    const [saturday, setSaturday] = useState(schedule ? schedule.saturday : 0);
    const [sunday, setSunday] = useState(schedule ? schedule.sunday : 0);
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (effectiveFrom === "") {
            setError("An effective date is required.");
            return;
        }
        await createSchedule({
            employeeId: employee.user.id,
            effectiveFrom,
            monday,
            tuesday,
            wednesday,
            thursday,
            friday,
            saturday,
            sunday,
        });
        onSaved();
        onClose();
    }

    return (
        <div className="modal">
            <div className="modal-box wide">
                <h3>Work schedule — {employee.user.username}</h3>
                <p>The new schedule applies from its effective date. Earlier schedules are kept.</p>

                <div className="week-grid">
                    <label>Mon<input type="number" step="0.5" min="0" value={monday} onChange={(e) => setMonday(Number(e.target.value))} /></label>
                    <label>Tue<input type="number" step="0.5" min="0" value={tuesday} onChange={(e) => setTuesday(Number(e.target.value))} /></label>
                    <label>Wed<input type="number" step="0.5" min="0" value={wednesday} onChange={(e) => setWednesday(Number(e.target.value))} /></label>
                    <label>Thu<input type="number" step="0.5" min="0" value={thursday} onChange={(e) => setThursday(Number(e.target.value))} /></label>
                    <label>Fri<input type="number" step="0.5" min="0" value={friday} onChange={(e) => setFriday(Number(e.target.value))} /></label>
                    <label>Sat<input type="number" step="0.5" min="0" value={saturday} onChange={(e) => setSaturday(Number(e.target.value))} /></label>
                    <label>Sun<input type="number" step="0.5" min="0" value={sunday} onChange={(e) => setSunday(Number(e.target.value))} /></label>
                </div>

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
