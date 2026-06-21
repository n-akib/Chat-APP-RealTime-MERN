import { API_URL } from "../constants/config.js";

export async function apiRequest(path, options = {}) {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      method: options.method ?? "GET",
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        ok: false,
        error: data.error ?? data.message ?? "Something went wrong",
      };
    }

    return { ok: true, data };
  } catch {
    return {
      ok: false,
      error: "Could not reach the server. Is the backend running?",
    };
  }
}
