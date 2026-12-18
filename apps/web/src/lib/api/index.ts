import { createApiClient } from "./client";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

/** Hooks vào AuthProvider (được gán khi provider mount). */
export const authHooks: {
  onSession?: Parameters<typeof createApiClient>[0]["onSession"];
  onAuthLost?: () => void;
} = {};

export const api = createApiClient({
  baseUrl: API_URL,
  onSession: (a) => authHooks.onSession?.(a),
  onAuthLost: () => authHooks.onAuthLost?.(),
});

export { ApiRequestError } from "./client";
