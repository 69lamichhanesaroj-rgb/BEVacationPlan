import { useState } from "react";
import type { Account } from "@/Types";
import { costOfRange, createRequest } from "@/api/FakeApi";

type Props = { day: string; onClose: () => void; onSaved: () => void };

export function RequestModal({ day, onClose, onSaved }: Props) {
    const [account, setAccount] = useState<Account>("weeks1_5");
    const [from, setFrom] = useState(day);
    const [to, setTo] = useState(day);

    const { workdays, hours } = costOfRange(from, to);

    async function submit() {
        await createRequest(account, from, to);
        onSaved();
        onClose();
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>New request</h3>
                <label>
                    Account{" "}
                    <select value={account} onChange={(e) => setAccount(e.target.value as Account)}>
                        <option value="weeks1_5">Weeks 1–5</option>
                        <option value="week6">Week 6</option>
                    </select>
                </label>
                <label>
                    From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                </label>
                <label>
                    To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                </label>
                <p>
                    {workdays} workday{workdays === 1 ? "" : "s"} = {hours.toFixed(2)}h
                </p>
                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={submit}>Submit</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
