import React from "react";
import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="container">
      <div className="card">
        <h1>PDF tools for your workflow</h1>
        <p className="muted">Merge, split, compress, rotate, watermark, protect and unlock PDFs.</p>
        <div className="row">
          <Link className="btn" to="/register">
            Get started
          </Link>
          <Link className="btn secondary" to="/pricing">
            View pricing
          </Link>
        </div>
      </div>
    </div>
  );
}
