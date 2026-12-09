import { useState } from "react";
import { firstOfNextMonth, type Parameter } from "@/Types";
import { api, errorMessage } from "@/api/client";

type Props = { parameter: Parameter; onClose: () => void; onSaved: () => void };

export function ParameterModal({ parameter, onClose, onSaved }: Props) {
    const [value, setValue] = useState(parameter.value);
    const [effectiveFrom, setEffectiveFrom] = useState(firstOfNextMonth());
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (value.trim() === "" || effectiveFrom === "") {
            setError("Enter a value and an effective date.");
            return;
        }
        try {
            await api.holidayRuleAddRule({ key: parameter.key, value, effectiveFrom });
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>Edit parameter</h3>
                <p>{parameter.key}</p>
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
