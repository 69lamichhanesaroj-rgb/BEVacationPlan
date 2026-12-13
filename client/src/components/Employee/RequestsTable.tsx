import { useState } from "react";
import { ObstacleModal } from "@/components/Employee/ObstacleModal";
import { accountName, type HolidayRequest } from "@/Types";
import { api, errorMessage } from "@/api/client";

type Props = { requests: HolidayRequest[]; onSaved: () => void };

export function RequestsTable({ requests, onSaved }: Props) {
    const [reportFor, setReportFor] = useState<HolidayRequest | null>(null);
    const today = new Date().toISOString().slice(0, 10);

    async function withdraw(request: HolidayRequest) {
        await api.holidayRequestWithdraw(request.id);
        onSaved();
    }

    async function cancel(request: HolidayRequest) {
        const reason = prompt("Why do you want to cancel this holiday?");
        if (!reason) return; // the employee pressed Cancel or wrote nothing

        try {
            await api.holidayRequestRequestCancellation(request.id, { reason });
            onSaved();
        } catch (e) {
            alert(await errorMessage(e));
        }
    }

    return (
        <>
            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Dates</th>
                        <th>Account</th>
                        <th>Hours</th>
                        <th>Status</th>
                        <th>Comment</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {requests.map((r) => (
                        <tr key={r.id}>
                            <td>
                                {r.startDate}–{r.endDate}
                            </td>
                            <td>{accountName(r.account)}</td>
                            <td>{r.hours.toFixed(2)}</td>
                            <td>{r.status}</td>
                            <td>{r.comment}</td>
                            <td>
                                {r.status === "Pending" && (
                                    <button className="btn btn-outline btn-sm" onClick={() => withdraw(r)}>
                                        Withdraw
                                    </button>
                                )}
                                {r.status === "Approved" && r.startDate > today && (
                                    <button className="btn btn-outline btn-sm" onClick={() => cancel(r)}>
                                        Request cancellation
                                    </button>
                                )}
                                {r.status === "Approved" && (
                                    <button className="btn btn-outline btn-sm" onClick={() => setReportFor(r)}>
                                        Report illness / obstacle
                                    </button>
                                )}
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
            {reportFor && <ObstacleModal request={reportFor} onClose={() => setReportFor(null)} onSaved={onSaved} />}
        </>
    );
}
