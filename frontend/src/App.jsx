import { useEffect, useState, useCallback } from "react";
import axios from "axios";

// In a single-service deploy (backend serves the built frontend), "/api" is
// same-origin and just works. For a split deploy (frontend and backend on
// different domains/hosts), set VITE_API_URL to the backend's full URL,
// e.g. https://your-backend.onrender.com/api
const API_BASE = import.meta.env.VITE_API_URL || "/api";
const api = axios.create({ baseURL: API_BASE });

function ScissorsDivider() {
  return (
    <div className="cut-line" aria-hidden="true">
      <div className="dash" />
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <circle cx="6" cy="6" r="3" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="6" cy="18" r="3" stroke="currentColor" strokeWidth="1.6" />
        <line x1="8.5" y1="8" x2="20" y2="18" stroke="currentColor" strokeWidth="1.6" />
        <line x1="8.5" y1="16" x2="20" y2="6" stroke="currentColor" strokeWidth="1.6" />
      </svg>
      <div className="dash" />
    </div>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable; fail silently
    }
  };

  return (
    <button className={`copy-btn ${copied ? "copied" : ""}`} onClick={handleCopy}>
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export default function App() {
  const [originalUrl, setOriginalUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    try {
      const { data } = await api.get("/urls");
      setHistory(data);
    } catch {
      // Non-fatal: history is a nice-to-have
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!originalUrl.trim()) {
      setError("Paste a URL to shorten it.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/shorten", {
        originalUrl: originalUrl.trim(),
        customAlias: customAlias.trim() || undefined,
      });
      setResult(data);
      setHistory((prev) => [data, ...prev]);
      setOriginalUrl("");
      setCustomAlias("");
      setShowAdvanced(false);
    } catch (err) {
      setError(err.response?.data?.error || "Couldn't shorten that link. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (code) => {
    try {
      await api.delete(`/urls/${code}`);
      setHistory((prev) => prev.filter((item) => item.shortCode !== code));
    } catch {
      // Non-fatal
    }
  };

  return (
    <div className="page">
      <div className="eyebrow">
        <span className="dot" />
        <span>MERN URL SHORTENER</span>
      </div>

      <div className="hero">
        <h1>
          Long links, <span className="cut">snipped</span> short.
        </h1>
        <p>
          Paste any URL and get a short, shareable link back instantly.
          Track clicks on everything you've snipped.
        </p>
      </div>

      <form className="card" onSubmit={handleSubmit}>
        <div className="field-row">
          <input
            type="url"
            placeholder="https://example.com/a/very/long/path?with=params"
            value={originalUrl}
            onChange={(e) => setOriginalUrl(e.target.value)}
            required
          />
          <button className="submit-btn" type="submit" disabled={loading}>
            {loading ? "Snipping…" : "Snip it"}
          </button>
        </div>

        <button
          type="button"
          className="advanced-toggle"
          onClick={() => setShowAdvanced((v) => !v)}
        >
          {showAdvanced ? "− hide custom alias" : "+ use a custom alias"}
        </button>

        {showAdvanced && (
          <div className="alias-row">
            <span className="prefix">/</span>
            <input
              type="text"
              placeholder="my-brand-name"
              value={customAlias}
              onChange={(e) => setCustomAlias(e.target.value)}
              maxLength={20}
            />
          </div>
        )}

        {error && <p className="error-text">{error}</p>}

        {result && (
          <>
            <ScissorsDivider />
            <div className="result">
              <div className="result-label">Ready to share</div>
              <div className="result-row">
                <a
                  className="short-link"
                  href={result.shortUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {result.shortUrl.replace(/^https?:\/\//, "")}
                </a>
                <CopyButton text={result.shortUrl} />
              </div>
            </div>
          </>
        )}
      </form>

      <div className="history">
        <div className="history-head">
          <h2>Recent links</h2>
          <span>{history.length} total</span>
        </div>

        <div className="history-list">
          {historyLoading && <div className="empty-state">Loading…</div>}

          {!historyLoading && history.length === 0 && (
            <div className="empty-state">
              Nothing snipped yet — your links will show up here.
            </div>
          )}

          {!historyLoading &&
            history.map((item) => (
              <div className="history-item" key={item.id || item.shortCode}>
                <div className="info">
                  <a
                    className="short"
                    href={item.shortUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {item.shortUrl.replace(/^https?:\/\//, "")}
                  </a>
                  <div className="original">{item.originalUrl}</div>
                </div>
                <span className="clicks">{item.clicks} clicks</span>
                <button
                  className="del-btn"
                  title="Delete"
                  onClick={() => handleDelete(item.shortCode)}
                >
                  ×
                </button>
              </div>
            ))}
        </div>
      </div>

      <footer>Express · MongoDB · React · Node</footer>
    </div>
  );
}
