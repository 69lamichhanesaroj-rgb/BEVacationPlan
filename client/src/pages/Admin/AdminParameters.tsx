import { useState } from "react";
import type { Parameter } from "@/Types";
import { ParameterModal } from "@/components/Admin/ParameterModal";

type Props = { parameters: Parameter[]; onSaved: () => void };

export function AdminParameters({ parameters, onSaved }: Props) {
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

            {edit && <ParameterModal parameter={edit} onClose={() => setEdit(null)} onSaved={onSaved} />}
        </>
    );
}
