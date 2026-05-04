import React from "react";
import { Link, useLocation } from "react-router-dom";

export default function BillingResult({ type }) {
  const loc = useLocation();
  return (
    <div className="container">
      <div className="card">
        <h2>{type === "success" ? "Subscription started" : "Checkout canceled"}</h2>
        <p className="muted">You can return to your dashboard.</p>
        <div className="row">
          <Link className="btn" to="/dashboard">
            Go to dashboard
          </Link>
          <Link className="btn secondary" to="/pricing">
            Billing
          </Link>
        </div>
        <p className="muted" style={{ marginTop: 12 }}>
          {loc.search ? `Session: ${loc.search}` : null}
        </p>
      </div>
    </div>
  );
}
