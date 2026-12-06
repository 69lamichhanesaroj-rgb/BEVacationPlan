import { useState } from "react";
import type { Parameter } from "@/Types";
import { saveParameter } from "@/api/FakeApi";

type Props = { parameter: Parameter; onClose: () => void; onSaved: () => void };

export function ParameterModal({ parameter, onClose, onSaved }: Props) {
    const [value, setValue] = useState(parameter.value);
    const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (value.trim() === "" || effectiveFrom === "") {
            setError("Enter a value and an effective date.");
            return;
        }
        await saveParameter(parameter.key, value, effectiveFrom);
        onSaved();
        onClose();
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>Edit parameter</h3>
                <p>{parameter.name}</p>
                <p>Current value: {parameter.value}</p>

                <label>
                    New value
                    <input value={value} onChange={(e) => setValue(e.target.value)} />
                </label>
                <label>
                    Effective from
                    <input type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
                </label>
                <p>The new value is added as a new version. Existing history is kept.</p>
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={save}>Save</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
