import React, { useEffect, useMemo, useState } from "react";
import api from "../lib/api";

function ToolCard({ title, description, children }) {
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      <p className="muted">{description}</p>
      {children}
    </div>
  );
}

export default function Dashboard({ user, setUser }) {
  const [usage, setUsage] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const remainingCredits = Number(user?.credits ?? 0);
  const isFreePlan = user?.plan === "free";

  const tools = useMemo(
    () => [
      { key: "merge", title: "Merge PDF", description: "Combine multiple PDFs into one." },
      { key: "split", title: "Split PDF", description: "Split by ranges like 1-2,3-5." },
      { key: "compress", title: "Compress PDF", description: "Reduce file size." },
      { key: "rotate", title: "Rotate PDF", description: "Rotate pages by 90/180/270." },
      { key: "watermark", title: "Add watermark", description: "Overlay text watermark on each page." },
      { key: "protect", title: "Protect PDF", description: "Encrypt with a password (requires qpdf on server)." },
      { key: "unlock", title: "Unlock PDF", description: "Decrypt with password (requires qpdf on server)." },
    ],
    []
  );

  async function refresh() {
    const me = await api.get("/user/me");
    setUser(me.data);
    const u = await api.get("/user/usage");
    setUsage(u.data.items || []);
  }

  useEffect(() => {
    refresh().catch(() => {});
  }, []);

  async function downloadBlob(response, filename) {
    const blob = new Blob([response.data], { type: response.headers["content-type"] || "application/octet-stream" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }

  async function runTool(tool, formData, filename) {
    setBusy(true);
    setError("");
    try {
      const res = await api.post(`/pdf/${tool}`, formData, {
        responseType: "arraybuffer",
        headers: { "Content-Type": "multipart/form-data" },
      });
      await downloadBlob(res, filename);
      await refresh();
    } catch (err) {
      if (err?.response?.status === 402) {
        setError("Credits finished. Upgrade your account to continue.");
      } else {
        setError(err?.response?.data?.message || "Request failed");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container">
      <div className="row">
        <div className="card" style={{ flex: 1, minWidth: 280 }}>
          <h2 style={{ marginTop: 0 }}>Dashboard</h2>
          <div className="muted">Plan: {user?.plan || "-"}</div>
          <div className="muted">Credits: {user?.plan === "pro" ? "Unlimited" : user?.credits ?? "-"}</div>
          {isFreePlan && remainingCredits <= 5 ? (
            <div style={{ marginTop: 10, color: remainingCredits <= 0 ? "#b91c1c" : "#b45309", fontWeight: 600 }}>
              {remainingCredits <= 0
                ? "Your free credits are finished. Upgrade your account to continue."
                : "You are close to the 5-credit limit. Upgrade your account for unlimited usage."}
            </div>
          ) : null}
          <div style={{ height: 12 }} />
          <button className="btn secondary" onClick={refresh} disabled={busy}>
            Refresh
          </button>
          {error ? <div style={{ color: "#b91c1c", marginTop: 12 }}>{error}</div> : null}
        </div>
        <div className="card" style={{ flex: 1, minWidth: 280 }}>
          <h3 style={{ marginTop: 0 }}>Recent usage</h3>
          <div style={{ maxHeight: 180, overflow: "auto" }}>
            {usage.length === 0 ? (
              <div className="muted">No usage yet.</div>
            ) : (
              usage.slice(0, 12).map((u) => (
                <div key={u._id} style={{ padding: "6px 0", borderBottom: "1px solid #e2e8f0" }}>
                  <div style={{ fontWeight: 600 }}>{u.tool}</div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {new Date(u.createdAt).toLocaleString()} {u.creditsCharged ? `• -${u.creditsCharged} credit` : ""}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div style={{ height: 16 }} />

      <div className="toolGrid">
        <ToolCard title={tools[0].title} description={tools[0].description}>
          <input id="merge" className="input" type="file" accept="application/pdf" multiple />
          <div style={{ height: 10 }} />
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              const el = document.getElementById("merge");
              const fd = new FormData();
              Array.from(el.files || []).forEach((f) => fd.append("files", f));
              runTool("merge", fd, "merged.pdf");
            }}
          >
            Merge
          </button>
        </ToolCard>

        <ToolCard title={tools[1].title} description={tools[1].description}>
          <input id="splitFile" className="input" type="file" accept="application/pdf" />
          <div style={{ height: 10 }} />
          <input id="splitRanges" className="input" placeholder="Ranges e.g. 1-2,3-5" />
          <div style={{ height: 10 }} />
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              const fileEl = document.getElementById("splitFile");
              const rangesEl = document.getElementById("splitRanges");
              const fd = new FormData();
              if (fileEl.files?.[0]) fd.append("file", fileEl.files[0]);
              fd.append("ranges", rangesEl.value || "");
              runTool("split", fd, "split.zip");
            }}
          >
            Split
          </button>
        </ToolCard>

        <ToolCard title={tools[2].title} description={tools[2].description}>
          <input id="compressFile" className="input" type="file" accept="application/pdf" />
          <div style={{ height: 10 }} />
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              const fileEl = document.getElementById("compressFile");
              const fd = new FormData();
              if (fileEl.files?.[0]) fd.append("file", fileEl.files[0]);
              runTool("compress", fd, "compressed.pdf");
            }}
          >
            Compress
          </button>
        </ToolCard>

        <ToolCard title={tools[3].title} description={tools[3].description}>
          <input id="rotateFile" className="input" type="file" accept="application/pdf" />
          <div style={{ height: 10 }} />
          <select id="rotateDeg" className="input" defaultValue="90">
            <option value="90">90</option>
            <option value="180">180</option>
            <option value="270">270</option>
            <option value="-90">-90</option>
          </select>
          <div style={{ height: 10 }} />
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              const fileEl = document.getElementById("rotateFile");
              const degEl = document.getElementById("rotateDeg");
              const fd = new FormData();
              if (fileEl.files?.[0]) fd.append("file", fileEl.files[0]);
              fd.append("degrees", degEl.value);
              runTool("rotate", fd, "rotated.pdf");
            }}
          >
            Rotate
          </button>
        </ToolCard>

        <ToolCard title={tools[4].title} description={tools[4].description}>
          <input id="wmFile" className="input" type="file" accept="application/pdf" />
          <div style={{ height: 10 }} />
          <input id="wmText" className="input" placeholder="Watermark text" />
          <div style={{ height: 10 }} />
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              const fileEl = document.getElementById("wmFile");
              const textEl = document.getElementById("wmText");
              const fd = new FormData();
              if (fileEl.files?.[0]) fd.append("file", fileEl.files[0]);
              fd.append("text", textEl.value || "");
              runTool("watermark", fd, "watermarked.pdf");
            }}
          >
            Watermark
          </button>
        </ToolCard>

        <ToolCard title={tools[5].title} description={tools[5].description}>
          <input id="protectFile" className="input" type="file" accept="application/pdf" />
          <div style={{ height: 10 }} />
          <input id="protectPw" className="input" placeholder="Password" type="password" />
          <div style={{ height: 10 }} />
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              const fileEl = document.getElementById("protectFile");
              const pwEl = document.getElementById("protectPw");
              const fd = new FormData();
              if (fileEl.files?.[0]) fd.append("file", fileEl.files[0]);
              fd.append("password", pwEl.value || "");
              runTool("protect", fd, "protected.pdf");
            }}
          >
            Protect
          </button>
        </ToolCard>

        <ToolCard title={tools[6].title} description={tools[6].description}>
          <input id="unlockFile" className="input" type="file" accept="application/pdf" />
          <div style={{ height: 10 }} />
          <input id="unlockPw" className="input" placeholder="Password" type="password" />
          <div style={{ height: 10 }} />
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              const fileEl = document.getElementById("unlockFile");
              const pwEl = document.getElementById("unlockPw");
              const fd = new FormData();
              if (fileEl.files?.[0]) fd.append("file", fileEl.files[0]);
              fd.append("password", pwEl.value || "");
              runTool("unlock", fd, "unlocked.pdf");
            }}
          >
            Unlock
          </button>
        </ToolCard>
      </div>
    </div>
  );
}
