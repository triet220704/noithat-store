import { createContext, useContext, useEffect, useState } from "react";
import { getCurrentUser, loginUser, logoutUser, registerUser, updateMyProfile } from "../services/authApi";
import { clearStoredAuth, getAccessToken, getStoredUser, updateStoredUser } from "../services/authSession";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    async function bootstrapAuth() {
      if (!getAccessToken()) {
        setAuthReady(true);
        return;
      }

      try {
        const user = await getCurrentUser();
        setCurrentUser(user);
      } catch {
        clearStoredAuth();
        setCurrentUser(null);
      } finally {
        setAuthReady(true);
      }
    }

    bootstrapAuth();
  }, []);

  const login = async (email, password) => {
    const auth = await loginUser({ email, password });
    setCurrentUser(auth.user);
    return auth.user;
  };

  const register = async (payload) => {
    const auth = await registerUser(payload);
    setCurrentUser(auth.user);
    return auth.user;
  };

  const updateProfile = async (payload) => {
    const user = await updateMyProfile(payload);
    setCurrentUser(user);
    updateStoredUser(user);
    return user;
  };

  const logout = () => {
    logoutUser();
    setCurrentUser(null);
  };

  return (
    <AuthContext.Provider value={{ currentUser, authReady, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
