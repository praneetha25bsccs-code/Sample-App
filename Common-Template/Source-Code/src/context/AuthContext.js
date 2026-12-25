import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const USERS_STORAGE_KEY = '@movingmate/users';
const CURRENT_USER_STORAGE_KEY = '@movingmate/current_user';

const AuthContext = createContext(null);

function toSessionUser(record) {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    createdAt: record.createdAt,
  };
}

async function readStoredUsers() {
  const raw = await AsyncStorage.getItem(USERS_STORAGE_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Local-only authentication provider backed by AsyncStorage (no backend).
 * Intended for offline prototyping and demos.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const raw = await AsyncStorage.getItem(CURRENT_USER_STORAGE_KEY);
        if (raw && isMounted) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.email) {
            setUser(parsed);
          }
        }
      } catch {
        // Ignore corrupted session data and start logged out.
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const register = async ({ name, email, password }) => {
    const trimmedName = (name || '').trim();
    const normalizedEmail = (email || '').trim().toLowerCase();

    try {
      const users = await readStoredUsers();
      const exists = users.some(
        (u) => (u.email || '').toLowerCase() === normalizedEmail
      );

      if (exists) {
        return { ok: false, error: 'Email already registered.' };
      }

      const newUserRecord = {
        id: String(Date.now()),
        name: trimmedName,
        email: normalizedEmail,
        password,
        createdAt: new Date().toISOString(),
      };

      const sessionUser = toSessionUser(newUserRecord);

      await AsyncStorage.setItem(
        USERS_STORAGE_KEY,
        JSON.stringify([...users, newUserRecord])
      );
      await AsyncStorage.setItem(
        CURRENT_USER_STORAGE_KEY,
        JSON.stringify(sessionUser)
      );

      setUser(sessionUser);
      return { ok: true, user: sessionUser };
    } catch {
      return {
        ok: false,
        error: 'Unable to register right now. Please try again.',
      };
    }
  };

  const login = async ({ email, password }) => {
    const normalizedEmail = (email || '').trim().toLowerCase();

    try {
      const users = await readStoredUsers();
      const match = users.find(
        (u) => (u.email || '').toLowerCase() === normalizedEmail
      );

      if (!match) {
        return { ok: false, error: 'No account found with this email.' };
      }

      if (match.password !== password) {
        return { ok: false, error: 'Wrong password.' };
      }

      const sessionUser = toSessionUser(match);
      await AsyncStorage.setItem(
        CURRENT_USER_STORAGE_KEY,
        JSON.stringify(sessionUser)
      );

      setUser(sessionUser);
      return { ok: true, user: sessionUser };
    } catch {
      return {
        ok: false,
        error: 'Unable to log in right now. Please try again.',
      };
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem(CURRENT_USER_STORAGE_KEY);
    } catch {
      // Even if storage removal fails, clear in-memory session immediately.
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        register,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}

export default AuthContext;
