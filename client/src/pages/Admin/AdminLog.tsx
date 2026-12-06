import type { HistoryEntry } from "@/Types";

type Props = { history: HistoryEntry[] };

export function AdminLog({ history }: Props) {
    return (
        <>
            <div className="section-head">
                <div>
                    <h3>Log</h3>
                    <p className="hint">Every change in the system: parameters, schedules, employees, calendar days and requests.</p>
                </div>
            </div>

            {history.length === 0 ? (
                <div className="hint">No changes recorded yet.</div>
            ) : (
                <div className="table-wrap">
                    <table className="table">
                        <thead>
                        <tr>
                            <th>Date</th>
                            <th>Change</th>
                        </tr>
                        </thead>
                        <tbody>
                        {history.map((entry) => (
                            <tr key={entry.id}>
                                <td>{entry.date}</td>
                                <td>{entry.text}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    );
}
