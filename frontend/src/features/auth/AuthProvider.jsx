
import { useEffect, useState } from "react";
import { AuthContext } from "./AuthContext.jsx";
import { apiRequest, setAccessToken } from "../../services/api.js";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const restoreSession = async () => {
      try {
        const response = await apiRequest("/auth/refresh", {
          method: "POST",
        });

        if (!mounted) return;

        setUser(response.data.user);
        setAccessToken(response.data.accessToken);
      } catch {
        if (!mounted) return;

        setUser(null);
        setAccessToken(null);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      mounted = false;
    };
  }, []);

  const login = (userData, token) => {
    setUser(userData);
    setAccessToken(token);
  };

  const logout = async () => {
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
      });
    } finally {
      setUser(null);
      setAccessToken(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
