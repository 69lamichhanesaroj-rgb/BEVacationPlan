import { accountName } from "@/Types";
import type { BalanceLineDto } from "@/api/Api";

export function BalanceCards({ balances }: { balances: BalanceLineDto[] | null }) {
    if (balances === null) {
        return (
            <div className="cards" aria-busy="true">
                {["Week15", "Week6"].map((account) => (
                    <section key={account} className="card">
                        <h2>{accountName(account)}</h2>
                        <p>– h available</p>
                        <p>– h earned in total</p>
                    </section>
                ))}
            </div>
        );
    }
    return (
        <div className="cards">
            {balances.map((b) => (
                <section key={b.account} className="card">
                    <h2>{accountName(b.account)}</h2>
                    <p>{b.availableHours.toFixed(2)}h available</p>
                    <p>{b.totalHours.toFixed(2)}h earned in total</p>
                </section>
            ))}
        </div>
    );
}
