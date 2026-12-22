import type { ApiError, AuthResponse } from "@pet-shop/shared";

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  constructor(init: { status: number; code: string; message: string; details?: unknown }) {
    super(init.message);
    this.name = "ApiRequestError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
  }
}

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  /** false: không đính kèm access token và không tự refresh (các endpoint /auth/*). */
  auth?: boolean;
  signal?: AbortSignal;
};

export type ApiClientOptions = {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  /** Gọi khi refresh thành công (cập nhật user trong context). */
  onSession?: (auth: AuthResponse) => void;
  /** Gọi khi phiên hết hạn và không refresh được. */
  onAuthLost?: () => void;
};

function buildUrl(base: string, path: string, query?: RequestOptions["query"]): string {
  const url = base.replace(/\/$/, "") + path;
  if (!query) return url;
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  }
  const qs = sp.toString();
  return qs ? `${url}?${qs}` : url;
}

async function toError(res: Response): Promise<ApiRequestError> {
  let body: Partial<ApiError> = {};
  try {
    body = (await res.json()) as Partial<ApiError>;
  } catch {
    /* thân phản hồi không phải JSON */
  }
  return new ApiRequestError({
    status: res.status,
    code: body.code ?? `HTTP_${res.status}`,
    message: body.message ?? "Đã có lỗi xảy ra, vui lòng thử lại",
    details: body.details,
  });
}

export function createApiClient(opts: ApiClientOptions) {
  const doFetch: typeof fetch = (...args) => (opts.fetchImpl ?? fetch)(...args);
  let accessToken: string | null = null;
  let refreshing: Promise<AuthResponse> | null = null;

  async function send(path: string, o: RequestOptions, token: string | null): Promise<Response> {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (o.body !== undefined) headers["Content-Type"] = "application/json";
    if (o.auth !== false && token) headers.Authorization = `Bearer ${token}`;
    try {
      return await doFetch(buildUrl(opts.baseUrl, path, o.query), {
        method: o.method ?? "GET",
        headers,
        body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
        credentials: "include",
        signal: o.signal,
      });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") throw e;
      throw new ApiRequestError({ status: 0, code: "NETWORK_ERROR", message: "Không kết nối được máy chủ" });
    }
  }

  /** Mọi lời gọi refresh đồng thời dùng chung một request (refresh token xoay vòng, gọi trùng sẽ bị coi là tái sử dụng). */
  function refresh(): Promise<AuthResponse> {
    if (!refreshing) {
      refreshing = (async () => {
        const res = await send("/auth/refresh", { method: "POST", auth: false }, null);
        if (!res.ok) throw await toError(res);
        const auth = (await res.json()) as AuthResponse;
        accessToken = auth.accessToken;
        opts.onSession?.(auth);
        return auth;
      })().finally(() => {
        refreshing = null;
      });
    }
    return refreshing;
  }

  async function request<T>(path: string, o: RequestOptions = {}): Promise<T> {
    let res = await send(path, o, accessToken);
    if (res.status === 401 && o.auth !== false) {
      try {
        const auth = await refresh();
        res = await send(path, o, auth.accessToken);
      } catch (e) {
        if (e instanceof DOMException) throw e;
        accessToken = null;
        opts.onAuthLost?.();
        throw e instanceof ApiRequestError && e.status === 0 ? e : await toError(res);
      }
    }
    if (!res.ok) throw await toError(res);
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  return {
    request,
    refresh,
    setToken(t: string | null) {
      accessToken = t;
    },
    getToken: () => accessToken,
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
