import { useEffect, useState } from "react";
import { accountName } from "@/Types";
import type { TransferOptionsDto } from "@/api/Api";
import { api, errorMessage } from "@/api/client";

type Props = { onClose: () => void; onSaved: () => void };

export function TransferModal({ onClose, onSaved }: Props) {
    // The backend says which periods can be transferred right now, and how much
    const [options, setOptions] = useState<TransferOptionsDto | null>(null);
    const [selected, setSelected] = useState(0);
    const [hours, setHours] = useState(0);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        api.transferOptions().then(setOptions);
    }, []);

    const option = options?.options[selected];

    async function submit() {
        if (!option) return;
        if (hours <= 0) {
            setError("Enter the number of hours to transfer.");
            return;
        }
        try {
            await api.transferSubmit({ account: option.account, sourceExpiresOn: option.sourceExpiresOn, hours });
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>Request transfer</h3>

                {!options && <p className="hint">Loading…</p>}
                {options && !options.enabled && <p>{options.message}</p>}
                {options && options.enabled && options.options.length === 0 && (
                    <p>There is nothing you can transfer right now.</p>
                )}

                {option && (
                    <>
                        <label>
                            From{" "}
                            <select value={selected} onChange={(e) => setSelected(Number(e.target.value))}>
                                {options!.options.map((o, index) => (
                                    <option key={index} value={index}>
                                        {accountName(o.account)}, period ending {o.sourceExpiresOn}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Hours (at most {option.maxTransferableHours}){" "}
                            <input type="number" min="0" step="0.01" value={hours} onChange={(e) => setHours(Number(e.target.value))} />
                        </label>
                        <p>
                            The hours will then expire on {option.newExpiresOn} instead. Request it before {option.deadline}.
                            The accountant approves it with a written agreement.
                        </p>
                    </>
                )}

                {error && <p className="error">{error}</p>}
                <div className="modal-actions">
                    {option && <button className="btn btn-primary" onClick={submit}>Submit</button>}
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
