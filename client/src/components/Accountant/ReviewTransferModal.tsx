import { useState } from "react";
import { accountName, type TransferRequest } from "@/Types";
import { api, errorMessage } from "@/api/client";

type Props = {
    transfer: TransferRequest;
    onClose: () => void;
    onSaved: () => void;
};

export function ReviewTransferModal({ transfer, onClose, onSaved }: Props) {
    const [agreement, setAgreement] = useState("");
    const [comment, setComment] = useState("");
    const [error, setError] = useState<string | null>(null);

    async function approve() {
        if (agreement.trim() === "") {
            setError("A reference to the written agreement is required.");
            return;
        }
        await save(() => api.transferApprove(transfer.id, { agreementReference: agreement, note: comment }));
    }

    async function reject() {
        if (comment.trim() === "") {
            setError("A comment is required when rejecting.");
            return;
        }
        await save(() => api.transferReject(transfer.id, { note: comment }));
    }

    async function save(call: () => Promise<unknown>) {
        try {
            await call();
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>Review transfer</h3>
                <p>{transfer.employeeName} · {accountName(transfer.account)} · {transfer.hours.toFixed(2)}h from the period ending {transfer.sourceExpiresOn}</p>
                {transfer.comment && <p>Employee's comment: {transfer.comment}</p>}
                <p>Up to 1 week can be moved to the next period, and only with a written agreement.</p>

                <label>
                    Written agreement (required when approving)
                    <input value={agreement} onChange={(e) => { setAgreement(e.target.value); setError(null); }} />
                </label>
                <label>
                    Comment (required when rejecting)
                    <textarea rows={3} value={comment} onChange={(e) => { setComment(e.target.value); setError(null); }} />
                </label>
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={approve}>Approve</button>
                    <button className="btn btn-outline" onClick={reject}>Reject</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
