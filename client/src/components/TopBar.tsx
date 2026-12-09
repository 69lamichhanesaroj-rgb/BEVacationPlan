import { NavLink } from "react-router";

type Props = {
    email: string;
    basePath: string;
    tabs: string[];
    onLogout: () => void;
};

export function TopBar({ email, basePath, tabs, onLogout }: Props) {
    return (
        <header className="topbar">
            <strong>Business Esbjerg</strong>
            <nav>
                {tabs.map((tab) => (
                    <NavLink key={tab} to={basePath + "/" + tab.toLowerCase()}>
                        {tab}
                    </NavLink>
                ))}
            </nav>
            <span className="spacer">{email}</span>
            <button className="btn btn-outline" onClick={onLogout}>Log out</button>
        </header>
    );
}
