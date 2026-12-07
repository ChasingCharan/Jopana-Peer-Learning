import { useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { languageName } from "../utils/format.js";

/** Shows peer text with a "Read in my language" toggle when it was written in another language. */
export default function Translatable({ kind, id, text, language }) {
  const { user } = useAuth();
  const [translated, setTranslated] = useState(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const target = user?.preferredLanguage ?? "en";
  const differs = language !== target;

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api.translate(kind, id);
      if (r.error) setError(r.error);
      else setTranslated(r.text);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="pre">{translated && !showOriginal ? translated : text}</p>
      {differs && (
        <div className="small">
          {!translated ? (
            <button className="link" disabled={busy} onClick={run}>
              {busy ? "Translating…" : `Read in ${languageName(target)}`}
            </button>
          ) : (
            <button className="link" onClick={() => setShowOriginal((s) => !s)}>
              {showOriginal ? `Show ${languageName(target)}` : "Show original"}
            </button>
          )}
          {error && <span className="error"> {error}</span>}
        </div>
      )}
    </div>
  );
}
