import { NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { RequireRole, useAuth } from "./lib/auth";
import { Alert } from "./components/ui";
import Home from "./pages/Home";
import Verify from "./pages/Verify";
import Shared from "./pages/Shared";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Setup from "./pages/Setup";
import Account from "./pages/Account";
import Student from "./pages/Student";
import FacultyHome from "./pages/faculty/FacultyHome";
import FacultySubmission from "./pages/faculty/FacultySubmission";
import Approvals from "./pages/admin/Approvals";
import Certificates from "./pages/admin/Certificates";
import CertificateReview from "./pages/admin/CertificateReview";
import Users from "./pages/admin/Users";
import History from "./pages/admin/History";
import Dashboard from "./pages/admin/Dashboard";

const NAV = {
  student: [["/student", "My certificates"]],
  faculty: [["/faculty", "Submit & track"]],
  admin: [["/admin/dashboard", "Dashboard"], ["/admin", "Approvals", true], ["/admin/certificates", "Certificates"], ["/admin/users", "Users"], ["/admin/history", "History"]],
};

export default function App() {
  const { user, logout, expired, clearExpired } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">CertiChain</NavLink>
        <nav aria-label="Main">
          <NavLink to="/verify">Verify</NavLink>
          {(NAV[user?.role] || []).map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end}>{label}</NavLink>
          ))}
        </nav>
        <div className="row">
          {user ? (
            <>
              <NavLink to="/account" className="pill" title={user.email}>{user.name} · {user.role}</NavLink>
              <button className="btn small secondary" onClick={() => { logout(); navigate("/"); }}>Log out</button>
            </>
          ) : (
            <NavLink to="/login" className="btn small">Log in</NavLink>
          )}
        </div>
      </header>

      {expired && (
        <div className="container slim">
          <Alert kind="warn" onClose={clearExpired}>Your session ended. Please log in again.</Alert>
        </div>
      )}

      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/verify/:certId" element={<Verify />} />
          <Route path="/share/:token" element={<Shared />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/account" element={<RequireRole roles={["student", "faculty", "admin"]}><Account /></RequireRole>} />
          <Route path="/student" element={<RequireRole roles={["student"]}><Student /></RequireRole>} />
          <Route path="/faculty" element={<RequireRole roles={["faculty"]}><FacultyHome /></RequireRole>} />
          <Route path="/faculty/submissions/:id" element={<RequireRole roles={["faculty"]}><FacultySubmission /></RequireRole>} />
          <Route path="/admin" element={<RequireRole roles={["admin"]}><Approvals /></RequireRole>} />
          <Route path="/admin/certificates" element={<RequireRole roles={["admin"]}><Certificates /></RequireRole>} />
          <Route path="/admin/certificates/:id" element={<RequireRole roles={["admin"]}><CertificateReview /></RequireRole>} />
          <Route path="/admin/users" element={<RequireRole roles={["admin"]}><Users /></RequireRole>} />
          <Route path="/admin/history" element={<RequireRole roles={["admin"]}><History /></RequireRole>} />
          <Route path="/admin/dashboard" element={<RequireRole roles={["admin"]}><Dashboard /></RequireRole>} />
          <Route path="*" element={<div className="card narrow center"><h2>Page not found</h2></div>} />
        </Routes>
      </main>

      <footer className="footer">CertiChain · Blockchain-based educational certificate verification</footer>
    </div>
  );
}
