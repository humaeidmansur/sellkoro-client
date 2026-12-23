import { API_BASE_URL } from "@/lib/api";

const TOKEN_LIFETIME_MS = 14 * 60 * 1000;

let tokenCache: { value: string; expiresAt: number } | undefined;

export class AuthTokenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthTokenError";
  }
}

export function clearAuthToken(): void {
  tokenCache = undefined;
}

export async function getAuthToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh && tokenCache && tokenCache.expiresAt > Date.now()) {
    return tokenCache.value;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/token`, {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    throw new AuthTokenError("Could not reach the SellKoro authentication service.");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new AuthTokenError("The authentication service returned an unreadable response.");
  }

  if (
    !response.ok ||
    typeof payload !== "object" ||
    payload === null ||
    !("token" in payload) ||
    typeof payload.token !== "string"
  ) {
    clearAuthToken();
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : "Your session has expired. Please sign in again.";
    throw new AuthTokenError(message);
  }

  tokenCache = {
    value: payload.token,
    expiresAt: Date.now() + TOKEN_LIFETIME_MS,
  };
  return payload.token;
}

export async function authenticatedFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("Authenticated API paths must be relative to the API origin.");
  }

  const send = async (token: string) =>
    fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        ...Object.fromEntries(new Headers(init.headers).entries()),
        Authorization: `Bearer ${token}`,
      },
    });

  let response = await send(await getAuthToken());
  if (response.status === 401) {
    clearAuthToken();
    const renewedToken = await getAuthToken(true);
    response = await send(renewedToken);
    if (response.status === 401) clearAuthToken();
  }
  return response;
}
