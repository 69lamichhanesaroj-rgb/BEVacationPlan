import type { Balance, HolidayRequest } from "@/Types";
import { BalanceCards } from "@/components/Employee/BalanceCards";
import { RequestsTable } from "@/components/Employee/RequestsTable";

type Props = { balances: Balance[]; requests: HolidayRequest[]; onSaved: () => void };

export function EmployeeDashboard({ balances, requests, onSaved }: Props) {
    return (
        <>
            <BalanceCards balances={balances} />
            <RequestsTable requests={requests} onSaved={onSaved} />
        </>
    );
}
