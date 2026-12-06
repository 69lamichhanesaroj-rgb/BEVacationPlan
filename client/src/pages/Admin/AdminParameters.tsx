import { useState } from "react";
import type { HistoryEntry, Parameter } from "@/Types";
import { ParameterModal } from "@/components/Admin/ParameterModal";

type Props = { parameters: Parameter[]; history: HistoryEntry[]; onSaved: () => void };

export function AdminParameters({ parameters, history, onSaved }: Props) {
    const [edit, setEdit] = useState<Parameter | null>(null);

    return (
        <>
            <div className="section-head">
                <div>
                    <h3>Parameters</h3>
                    <p className="hint">New values apply from their effective date and do not overwrite history.</p>
                </div>
            </div>

            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Parameter</th>
                        <th>Value</th>
                        <th>Effective from</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {parameters.map((parameter) => (
                        <tr key={parameter.key}>
                            <td>{parameter.name}</td>
                            <td>{parameter.value}</td>
                            <td>{parameter.effectiveFrom}</td>
                            <td>
                                <button className="btn btn-outline btn-sm" onClick={() => setEdit(parameter)}>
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
                    <h3>Change history</h3>
                    <p className="hint">Changes to parameters, schedules, employees, calendar days and requests.</p>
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

            {edit && <ParameterModal parameter={edit} onClose={() => setEdit(null)} onSaved={onSaved} />}
        </>
    );
}
