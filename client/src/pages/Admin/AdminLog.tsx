import type { ChangeLogEntryDto } from "@/api/Api";

type Props = { history: ChangeLogEntryDto[] };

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
                            <th>Time (UTC)</th>
                            <th>By</th>
                            <th>Change</th>
                        </tr>
                        </thead>
                        <tbody>
                        {history.map((entry) => (
                            <tr key={entry.id}>
                                <td>{entry.atUtc.slice(0, 16).replace("T", " ")}</td>
                                <td>{entry.by}</td>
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
