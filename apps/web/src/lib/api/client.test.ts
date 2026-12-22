import { describe, expect, it, vi } from "vitest";
import type { AuthResponse } from "@pet-shop/shared";
import { ApiRequestError, createApiClient } from "./client";

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const auth = (token: string): AuthResponse => ({
  accessToken: token,
  expiresIn: 900,
  user: { id: "u", email: "a@b.vn", fullName: "A", phone: null, role: "customer", emailVerified: true, createdAt: "2026-01-01" },
});

describe("api client", () => {
  it("tự refresh một lần khi 401 và thử lại với token mới", async () => {
    const seen: (string | null)[] = [];
    const fetchImpl = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const u = String(url);
      if (u.endsWith("/auth/refresh")) return json(200, auth("new"));
      const h = new Headers(init?.headers).get("Authorization");
      seen.push(h);
      return h === "Bearer new" ? json(200, { ok: 1 }) : json(401, { statusCode: 401, code: "UNAUTHORIZED", message: "x" });
    });
    const onSession = vi.fn();
    const api = createApiClient({ baseUrl: "http://x/api", fetchImpl: fetchImpl as unknown as typeof fetch, onSession });
    api.setToken("old");
    await expect(api.request("/users/me")).resolves.toEqual({ ok: 1 });
    expect(seen).toEqual(["Bearer old", "Bearer new"]);
    expect(onSession).toHaveBeenCalledTimes(1);
  });

  it("các request 401 đồng thời chỉ gọi refresh một lần", async () => {
    let refreshCalls = 0;
    const fetchImpl = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (String(url).endsWith("/auth/refresh")) {
        refreshCalls++;
        await new Promise((r) => setTimeout(r, 10));
        return json(200, auth("new"));
      }
      return new Headers(init?.headers).get("Authorization") === "Bearer new" ? json(200, {}) : json(401, { code: "UNAUTHORIZED" });
    });
    const api = createApiClient({ baseUrl: "http://x", fetchImpl: fetchImpl as unknown as typeof fetch });
    await Promise.all([api.request("/a"), api.request("/b"), api.request("/c")]);
    expect(refreshCalls).toBe(1);
  });

  it("refresh thất bại thì báo mất phiên và ném lỗi 401", async () => {
    const fetchImpl = vi.fn(async () => json(401, { statusCode: 401, code: "UNAUTHORIZED", message: "hết hạn" }));
    const onAuthLost = vi.fn();
    const api = createApiClient({ baseUrl: "http://x", fetchImpl: fetchImpl as unknown as typeof fetch, onAuthLost });
    await expect(api.request("/users/me")).rejects.toMatchObject({ status: 401 });
    expect(onAuthLost).toHaveBeenCalledTimes(1);
    expect(api.getToken()).toBeNull();
  });

  it("không refresh với auth:false và trả ApiRequestError có mã lỗi", async () => {
    const fetchImpl = vi.fn(async () => json(400, { statusCode: 400, code: "OTP_INVALID", message: "Sai mã" }));
    const api = createApiClient({ baseUrl: "http://x", fetchImpl: fetchImpl as unknown as typeof fetch });
    const err = (await api.request("/auth/verify-otp", { method: "POST", body: {}, auth: false }).catch((e) => e)) as ApiRequestError;
    expect(err).toBeInstanceOf(ApiRequestError);
    expect(err.code).toBe("OTP_INVALID");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("204 trả undefined và query bỏ giá trị rỗng", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response(null, { status: 204 }));
    const api = createApiClient({ baseUrl: "http://x/api/", fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(api.request("/notifications/read-all", { method: "POST", query: { a: 1, b: "", c: undefined } })).resolves.toBeUndefined();
    expect(String(fetchImpl.mock.calls[0][0])).toBe("http://x/api/notifications/read-all?a=1");
  });
});
