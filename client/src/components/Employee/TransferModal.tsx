import { useState } from "react";
import type { Account } from "@/Types";
import { createTransfer } from "@/api/FakeApi";

type Props = { onClose: () => void; onSaved: () => void };

export function TransferModal({ onClose, onSaved }: Props) {
    const [account, setAccount] = useState<Account>("weeks1_5");
    const [hours, setHours] = useState(0);
    const [error, setError] = useState<string | null>(null);

    async function submit() {
        if (hours <= 0) {
            setError("Enter the number of hours to transfer.");
            return;
        }
        await createTransfer(account, hours);
        onSaved();
        onClose();
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>Request transfer</h3>
                <label>
                    Account{" "}
                    <select value={account} onChange={(e) => setAccount(e.target.value as Account)}>
                        <option value="weeks1_5">Weeks 1–5</option>
                        <option value="week6">Week 6</option>
                    </select>
                </label>
                <label>
                    Hours <input type="number" min="0" step="0.01" value={hours} onChange={(e) => setHours(Number(e.target.value))} />
                </label>
                <p>At most 1 week of unused holiday can be moved to the next period. The accountant approves or rejects it.</p>
                {error && <p className="error">{error}</p>}
                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={submit}>Submit</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
