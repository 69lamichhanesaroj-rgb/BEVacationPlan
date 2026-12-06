import type { Absence } from "@/Types";

// onRequest is only passed on the employee calendar, where the panel also shows a "Request holiday" button.
type Props = { day: string | null; absences: Absence[]; onRequest?: () => void };

export function AbsenceList({ day, absences, onRequest }: Props) {
    if (!day) {
        return (
            <section className="card">
                <h2>No day selected</h2>
                <div className="hint">Click a day in the calendar to see who is on holiday.</div>
            </section>
        );
    }

    const away = absences.filter((a) => a.startDate <= day && day <= a.endDate);

    return (
        <section className="card">
            <h2>{day}</h2>
            {onRequest && (
                <button className="btn btn-primary card-button" onClick={onRequest}>Request holiday</button>
            )}

            <h3 className="panel-title">Away on this day</h3>
            {away.length === 0 ? (
                <div className="hint">No one is on holiday on this day.</div>
            ) : (
                <ul className="day-list">
                    {away.map((absence) => (
                        <li key={absence.id}>
                            <strong>{absence.employeeName}</strong>
                            <span className="capitalize">{absence.status}</span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
