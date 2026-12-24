const SESSION_KEY = "vc-session-id";

export function getSessionId() {
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export function resetSessionId() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
  return getSessionId();
}

export function buildChatBody({ message, sessionId, settings }) {
  return {
    sessionId,
    message,
    model: settings.selectedModel,
    detectMood: settings.moodDetectionEnabled,
    sensitivity: settings.sensitivity,
    tone: settings.aiTone,
    language: settings.language,
  };
}

export async function clearServerSession(apiBase, sessionId) {
  const res = await fetch(`${apiBase}/api/session/${encodeURIComponent(sessionId)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(`Failed to clear server session (${res.status})`);
  }
  return res.json().catch(() => ({ ok: true }));
}
