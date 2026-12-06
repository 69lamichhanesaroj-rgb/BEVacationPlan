import { useState } from "react";
import { accountName, type Employee, type HolidayRequest } from "@/Types";
import { ReviewRequestModal } from "@/components/Accountant/ReviewRequestModal";

type Props = { employees: Employee[]; requests: HolidayRequest[]; onSaved: () => void };

export function AccountantRequests({ employees, requests, onSaved }: Props) {
    const [review, setReview] = useState<HolidayRequest | null>(null);

    const pending = requests.filter((r) => r.status === "pending");
    const finished = requests.filter((r) => r.status !== "pending");
    const sorted = [...pending, ...finished];

    const reviewEmployee = review
        ? employees.find((e) => e.user.id === review.employeeId)
        : undefined;

    return (
        <>
            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Employee</th>
                        <th>Account</th>
                        <th>Dates</th>
                        <th>Workdays</th>
                        <th>Hours</th>
                        <th>Status</th>
                        <th>Comment</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {sorted.map((request) => {
                        const employee = employees.find((e) => e.user.id === request.employeeId);

                        return (
                            <tr key={request.id}>
                                <td>{employee ? employee.user.username : "Unknown"}</td>
                                <td>{accountName(request.account)}</td>
                                <td>{request.from}–{request.to}</td>
                                <td>{request.workdays}</td>
                                <td>{request.hours}</td>
                                <td className="capitalize">{request.status}</td>
                                <td>{request.comment}</td>
                                <td>
                                    {request.status === "pending" && (
                                        <button className="btn btn-outline btn-sm" onClick={() => setReview(request)}>
                                            Review
                                        </button>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                    </tbody>
                </table>
            </div>
            {review && reviewEmployee && (
                <ReviewRequestModal
                    request={review}
                    employee={reviewEmployee}
                    onClose={() => setReview(null)}
                    onSaved={onSaved}
                />
            )}
        </>
    );
}
