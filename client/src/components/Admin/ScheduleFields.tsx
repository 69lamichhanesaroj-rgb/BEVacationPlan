import type { WorkDay } from "@/Types";

const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

type Props = { days: WorkDay[]; onChange: (days: WorkDay[]) => void };

// Time inputs for Monday to Friday. Used when creating an employee and when adding a new schedule.
export function ScheduleFields({ days, onChange }: Props) {
    function setTime(index: number, field: "from" | "to", value: string) {
        const copy = days.map((day) => ({ ...day }));
        copy[index]![field] = value;
        onChange(copy);
    }

    return (
        <div className="schedule-grid">
            <div className="schedule-row">
                <span></span>
                <span className="hint">From</span>
                <span className="hint">To</span>
            </div>
            {days.map((day, index) => (
                <div className="schedule-row" key={index}>
                    <span>{dayNames[index]}</span>
                    <input type="time" value={day.from} onChange={(e) => setTime(index, "from", e.target.value)} />
                    <input type="time" value={day.to} onChange={(e) => setTime(index, "to", e.target.value)} />
                </div>
            ))}
        </div>
    );
}
