type Props = {
    username: string;
    tabs: string[];
    active: string;
    onTab: (tab: string) => void;
    onLogout: () => void;
};

export function TopBar({ username, tabs, active, onTab, onLogout }: Props) {
    return (
        <header className="topbar">
            <strong>Business Esbjerg</strong>
            <nav>
                {tabs.map((tab) => (
                    <button key={tab} onClick={() => onTab(tab)} disabled={tab === active}>
                        {tab}
                    </button>
                ))}
            </nav>
            <span className="spacer">{username}</span>
            <button className="btn btn-outline" onClick={onLogout}>Log out</button>
        </header>
    );
}
