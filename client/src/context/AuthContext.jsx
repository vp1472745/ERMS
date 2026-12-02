import { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('erms_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkAuth() {
      const token = localStorage.getItem('erms_token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await authService.getMe();
        setUser(res.data.user);
        localStorage.setItem('erms_user', JSON.stringify(res.data.user));
      } catch (err) {
        localStorage.removeItem('erms_token');
        localStorage.removeItem('erms_user');
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    checkAuth();
  }, []);

  async function login(email, password) {
    const res = await authService.login({ email, password });
    const { token, user: loggedInUser } = res.data;
    localStorage.setItem('erms_token', token);
    localStorage.setItem('erms_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  }

  function logout() {
    localStorage.removeItem('erms_token');
    localStorage.removeItem('erms_user');
    setUser(null);
  }

  function updateUserState(updatedUser) {
    setUser(updatedUser);
    localStorage.setItem('erms_user', JSON.stringify(updatedUser));
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUserState }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

