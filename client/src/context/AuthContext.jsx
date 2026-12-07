import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokenStore } from "../api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const s = await api.getSession();
      setUser(s.user);
      setUnread(s.unread);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const signIn = async (userId) => {
    const { token, user: u } = await api.switchUser(userId);
    tokenStore.set(token);
    setUser(u);
    await refresh();
    return u;
  };
  const signOut = () => {
    tokenStore.set(null);
    setUser(null);
    setUnread(0);
  };

  return <AuthContext.Provider value={{ user, unread, loading, refresh, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
