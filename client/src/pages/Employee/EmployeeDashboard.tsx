import { useEffect, useState } from "react";
import { accountName, type HolidayRequest, type TransferRequest } from "@/Types";
import type { BalanceLineDto } from "@/api/Api";
import { api } from "@/api/client";
import { BalanceCards } from "@/components/Employee/BalanceCards";
import { RequestsTable } from "@/components/Employee/RequestsTable";
import { TransferModal } from "@/components/Employee/TransferModal";

type Props = { requests: HolidayRequest[]; transfers: TransferRequest[]; onSaved: () => void };

export function EmployeeDashboard({ requests, transfers, onSaved }: Props) {
    const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
    const [balances, setBalances] = useState<BalanceLineDto[]>([]);
    const [showTransfer, setShowTransfer] = useState(false);

    async function loadBalances() {
        if (date === "") return;
        const balance = await api.ledgerMyBalance({ date });
        setBalances(balance.accounts);
    }

    useEffect(() => {
        loadBalances();
    }, [date]);

    return (
        <>
            <div className="section-head">
                <div>
                    <h3>My balance</h3>
                    <p className="hint">Pick a date to see how much holiday you will have on that day.</p>
                </div>
                <input className="date-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <BalanceCards balances={balances} />

            <div className="section-head">
                <h3>My requests</h3>
            </div>
            <RequestsTable requests={requests} onSaved={onSaved} />

            <div className="section-head">
                <div>
                    <h3>Transfer requests</h3>
                    <p className="hint">Move up to 1 week of unused holiday to the next period.</p>
                </div>
                <button className="btn btn-outline" onClick={() => setShowTransfer(true)}>Request transfer</button>
            </div>
            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Account</th>
                        <th>Hours</th>
                        <th>Status</th>
                        <th>Comment</th>
                    </tr>
                    </thead>
                    <tbody>
                    {transfers.map((t) => (
                        <tr key={t.id}>
                            <td>{accountName(t.account)}</td>
                            <td>{t.hours.toFixed(2)}</td>
                            <td className="capitalize">{t.status}</td>
                            <td>{t.comment}</td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            {showTransfer && <TransferModal onClose={() => setShowTransfer(false)} onSaved={onSaved} />}
        </>
    );
}
