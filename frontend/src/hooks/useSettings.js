import { useCallback, useEffect, useState } from "react";
import { DEFAULT_SETTINGS } from "../config/settingsOptions";

const STORAGE_KEY = "vc-settings";

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { ...DEFAULT_SETTINGS };

    const merged = { ...DEFAULT_SETTINGS };
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (Object.prototype.hasOwnProperty.call(parsed, key)) {
        merged[key] = parsed[key];
      }
    }
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function useSettings() {
  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota or private-mode failures
    }
  }, [settings]);

  const update = useCallback((key, value) => {
    if (!Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, key)) return;
    setSettings((prev) => {
      const nextValue = typeof value === "function" ? value(prev[key]) : value;
      return { ...prev, [key]: nextValue };
    });
  }, []);

  return { settings, update };
}
