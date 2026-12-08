"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

type ThemeMode = "light" | "dark";

interface ThemeScopeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
}

interface ThemeScopeProviderProps {
  children: React.ReactNode;
  storageKey: string;
  legacyStorageKey?: string;
  scopeClassName: string;
  applyToDocument?: boolean;
}

const ThemeScopeContext = createContext<ThemeScopeContextValue | null>(null);

export function ThemeScopeProvider({
  children,
  storageKey,
  legacyStorageKey,
  scopeClassName,
  applyToDocument = false,
}: ThemeScopeProviderProps) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [themeLoaded, setThemeLoaded] = useState(false);

  useEffect(() => {
    const storedTheme = window.localStorage.getItem(storageKey);
    const savedTheme =
      storedTheme ??
      (legacyStorageKey
        ? window.localStorage.getItem(legacyStorageKey)
        : null);
    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
      if (!storedTheme) {
        window.localStorage.setItem(storageKey, savedTheme);
      }
    }
    setThemeLoaded(true);
  }, [legacyStorageKey, storageKey]);

  useEffect(() => {
    if (!applyToDocument || !themeLoaded) return;
    const originalClassName = document.documentElement.className;
    return () => {
      document.documentElement.className = originalClassName;
    };
  }, [applyToDocument, themeLoaded]);

  useEffect(() => {
    if (!applyToDocument || !themeLoaded) return;
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(theme);
  }, [applyToDocument, theme, themeLoaded]);

  const toggleTheme = useCallback(() => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    window.localStorage.setItem(storageKey, nextTheme);
    setTheme(nextTheme);
  }, [storageKey, theme]);

  return (
    <ThemeScopeContext.Provider value={{ theme, toggleTheme }}>
      <div
        className={`theme-scope-root ${scopeClassName} ${theme}`}
        data-theme={theme}
      >
        {children}
      </div>
    </ThemeScopeContext.Provider>
  );
}

export function useThemeScope() {
  const context = useContext(ThemeScopeContext);
  if (!context) {
    throw new Error("useThemeScope must be used within ThemeScopeProvider");
  }
  return context;
}
