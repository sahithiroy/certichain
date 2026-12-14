import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api, hasToken, setToken, setUnauthorizedHandler } from "./api";

const AuthContext = createContext(null);
const USER_KEY = "cc_user";

export const homeFor = (role) => ({ student: "/student", faculty: "/faculty", admin: "/admin" }[role] || "/");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (hasToken() ? JSON.parse(sessionStorage.getItem(USER_KEY) || "null") : null));
  const [expired, setExpired] = useState(false);

  const logout = useCallback(() => {
    setToken(null);
    sessionStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => { logout(); setExpired(true); });
    // Confirm a saved session is still valid (account may have been disabled)
    if (hasToken()) api("/api/auth/me").then((u) => { setUser(u); sessionStorage.setItem(USER_KEY, JSON.stringify(u)); }).catch(() => {});
  }, [logout]);

  const startSession = ({ token, user: u }) => {
    setToken(token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
    setExpired(false);
    return u;
  };

  const login = async (email, password) =>
    startSession(await api("/api/auth/login", { method: "POST", json: { email, password } }));

  // First-run setup: creates the first admin account and logs it in
  const setupAdmin = async (details) =>
    startSession(await api("/api/auth/setup", { method: "POST", json: details }));

  return (
    <AuthContext.Provider value={{ user, login, setupAdmin, logout, expired, clearExpired: () => setExpired(false) }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

/** Shows children only to logged-in users with one of the given roles. */
export function RequireRole({ roles, children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (!roles.includes(user.role))
    return (
      <div className="card narrow center">
        <h2>No access</h2>
        <p className="muted">This page is for {roles.join(" / ")} accounts. You are logged in as {user.role}.</p>
      </div>
    );
  return children;
}
