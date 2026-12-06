import { accountName, type Balance } from "@/Types";

export function BalanceCards({ balances }: { balances: Balance[] }) {
    return (
        <div className="cards">
            {balances.map((b) => (
                <section key={b.account} className="card">
                    <h2>{accountName(b.account)}</h2>
                    <p>{b.remainingHours.toFixed(2)}h ({b.remainingDays}d) — expires {b.expiry}</p>
                    <p>{b.description}</p>
                </section>
            ))}
        </div>
    );
}
