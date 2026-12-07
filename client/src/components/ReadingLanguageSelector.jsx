import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { LANGUAGES } from "../utils/format.js";

export default function ReadingLanguageSelector() {
  const { user, refresh } = useAuth();

  return (
    <select
      aria-label="Reading language"
      value={user?.preferredLanguage ?? "en"}
      onChange={async (e) => {
        await api.setLanguage(e.target.value);
        await refresh();
      }}
    >
      {LANGUAGES.map((l) => (
        <option key={l.code} value={l.code}>{l.label}</option>
      ))}
    </select>
  );
}
