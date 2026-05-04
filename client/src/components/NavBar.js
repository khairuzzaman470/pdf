import React from "react";
import { Link, useNavigate } from "react-router-dom";

export default function NavBar({ user }) {
  const nav = useNavigate();

  function logout() {
    localStorage.removeItem("token");
    nav("/login");
  }

  return (
    <div className="nav">
      <div className="title">
        <Link to={user ? "/dashboard" : "/"}>PDF SaaS</Link>
      </div>
      <div className="links">
        {user ? (
          <>
            <span className="muted">{user.email}</span>
            <button className="btn secondary" onClick={() => nav("/pricing")}>
              Billing
            </button>
            <button className="btn secondary" onClick={logout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link className="btn secondary" to="/login">
              Login
            </Link>
            <Link className="btn" to="/register">
              Create account
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
