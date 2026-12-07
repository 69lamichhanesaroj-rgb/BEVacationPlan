import "./index.css";

import { useState } from "react";
import type { User } from "@/Types";
import { LoginPage } from "@/pages/loginPage";
import { EmployeeMain } from "@/pages/Employee/EmployeeMain";
import { AccountantMain } from "@/pages/Accountant/AccountantMain";
import { AdminMain } from "@/pages/Admin/AdminMain";

export function App() {
    const [user, setUser] = useState<User | null>(null);

    if (user == null) return <LoginPage onLogin={setUser} />;

    if (user.role == "employee") return <EmployeeMain me={user} onLogout={() => setUser(null)} />;

    if (user.role == "accountant") return <AccountantMain me={user} onLogout={() => setUser(null)} />;

    return <AdminMain me={user} onLogout={() => setUser(null)} />;
}

export default App;
