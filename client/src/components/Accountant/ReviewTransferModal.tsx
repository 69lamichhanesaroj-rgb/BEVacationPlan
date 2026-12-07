import { useState } from "react";
import { accountName, type Employee, type TransferRequest } from "@/Types";
import { updateTransfer } from "@/api/FakeApi";

type Props = {
    transfer: TransferRequest;
    employee: Employee;
    onClose: () => void;
    onSaved: () => void;
};

export function ReviewTransferModal({ transfer, employee, onClose, onSaved }: Props) {
    const [comment, setComment] = useState(transfer.comment);
    const [error, setError] = useState<string | null>(null);

    async function save(status: "approved" | "rejected") {
        if (status === "rejected" && comment.trim() === "") {
            setError("A comment is required when rejecting.");
            return;
        }
        await updateTransfer(transfer.id, status, comment);
        onSaved();
        onClose();
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>Review transfer</h3>
                <p>{employee.user.username} · {accountName(transfer.account)} · {transfer.hours.toFixed(2)}h</p>
                <p>Up to 1 week can be moved to the next period, and only with a written agreement.</p>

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
                    <button className="btn btn-primary" onClick={() => save("approved")}>Approve</button>
                    <button className="btn btn-outline" onClick={() => save("rejected")}>Reject</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
