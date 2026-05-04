import React, { useState } from "react";
import api from "../lib/api";

export default function Pricing({ user, refreshUser }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function goCheckout() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/billing/checkout");
      window.location.href = data.url;
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to start checkout");
    } finally {
      setLoading(false);
    }
  }

  async function openPortal() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/billing/portal");
      window.location.href = data.url;
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to open billing portal");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="row">
        <div className="card" style={{ flex: 1, minWidth: 280 }}>
          <h3>Free</h3>
          <p className="muted">5 credits included</p>
          <p className="muted">Best for occasional use.</p>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 280, borderColor: "#0f172a" }}>
          <h3>Pro</h3>
          <p className="muted">Unlimited usage</p>
          <p className="muted">Stripe subscription</p>
          {error ? <div style={{ color: "#b91c1c", marginBottom: 12 }}>{error}</div> : null}
          {user?.plan === "pro" ? (
            <button className="btn" disabled={loading} onClick={openPortal}>
              {loading ? "Opening..." : "Manage subscription"}
            </button>
          ) : (
            <button className="btn" disabled={loading} onClick={goCheckout}>
              {loading ? "Redirecting..." : "Upgrade to Pro"}
            </button>
          )}
        </div>
      </div>
      <div style={{ height: 16 }} />
      <button className="btn secondary" onClick={refreshUser}>
        Refresh plan
      </button>
    </div>
  );
}
