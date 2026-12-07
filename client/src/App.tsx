import "./index.css";

import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import type { User } from "@/Types";
import { clearLogin, getSavedUser } from "@/api/client";
import { LoginPage } from "@/pages/loginPage";
import { EmployeeMain } from "@/pages/Employee/EmployeeMain";
import { AccountantMain } from "@/pages/Accountant/AccountantMain";
import { AdminMain } from "@/pages/Admin/AdminMain";

function homePath(user: User | null): string {
    return user ? "/" + user.role : "/login";
}

export function App() {
    const [user, setUser] = useState<User | null>(getSavedUser());

    function logout() {
        clearLogin();
        setUser(null);
    }
    
    function page(role: string, element: React.ReactNode) {
        return user?.role === role ? element : <Navigate to={homePath(user)} />;
    }

    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={user ? <Navigate to={homePath(user)} /> : <LoginPage onLogin={setUser} />} />
                <Route path="/employee/*" element={page("employee", <EmployeeMain me={user!} onLogout={logout} />)} />
                <Route path="/accountant/*" element={page("accountant", <AccountantMain me={user!} onLogout={logout} />)} />
                <Route path="/admin/*" element={page("admin", <AdminMain me={user!} onLogout={logout} />)} />
                <Route path="*" element={<Navigate to={homePath(user)} />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
