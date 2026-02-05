import { useCallback } from "react";
import { useAuth } from "../context/AuthContext";

export function useApi() {
  const { token } = useAuth();

  const apiFetch = useCallback(async (url: string, options: RequestInit = {}): Promise<Response> => {
    const headers = new Headers(options.headers);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    if (options.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    return fetch(url, { ...options, headers });
  }, [token]);

  return { apiFetch };
}
