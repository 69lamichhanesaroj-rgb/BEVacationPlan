import { useState } from "react";
import { accountName, type EmployeeWithBalances, type HolidayRequest } from "@/Types";
import { api, errorMessage } from "@/api/client";

type Props = {
    request: HolidayRequest;
    employee: EmployeeWithBalances;
    onClose: () => void;
    onSaved: () => void;
};

export function ReviewRequestModal({ request, employee, onClose, onSaved }: Props) {
    const [comment, setComment] = useState("");
    const [error, setError] = useState<string | null>(null);

    const isCancellation = request.status === "CancellationRequested";
    const balance = employee.balances.find((b) => b.account === request.account);
    const availableHours = balance ? balance.availableHours : 0;

    async function save(approve: boolean) {
        if (!approve && comment.trim() === "") {
            setError("A comment is required when rejecting.");
            return;
        }

        const note = { note: comment };

        try {
            if (isCancellation && approve) await api.holidayRequestApproveCancellation(request.id, note);
            if (isCancellation && !approve) await api.holidayRequestDenyCancellation(request.id, note);
            if (!isCancellation && approve) await api.holidayRequestApprove(request.id, note);
            if (!isCancellation && !approve) await api.holidayRequestReject(request.id, note);
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>{isCancellation ? "Review cancellation" : "Review request"}</h3>
                <p>{request.employeeName} · {accountName(request.account)}</p>
                <p>{request.startDate}–{request.endDate} · {request.hours.toFixed(2)}h</p>
                {request.comment && <p>Employee's comment: {request.comment}</p>}

                {isCancellation ? (
                    <p>The employee wants to cancel this approved holiday. Approving gives the hours back.</p>
                ) : (
                    <ul className="check-list">
                        <li>Balance: {request.hours.toFixed(2)}h needed, {availableHours.toFixed(2)}h available (up to 1 week of holiday debt is allowed)</li>
                        <li>
                            {request.account === "Week6"
                                ? "Week 6: approve at employee request unless work makes it impossible"
                                : "Main holiday: 15 workdays between 1 May and 30 Sep when applicable"}
                        </li>
                    </ul>
                )}

                <label>
                    Comment (required when rejecting)
                    <textarea
                        rows={3}
                        value={comment}
                        onChange={(e) => {
                            setComment(e.target.value);
                            setError(null);
                        }}
                    />
                </label>
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={() => save(true)}>Approve</button>
                    <button className="btn btn-outline" onClick={() => save(false)}>Reject</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
