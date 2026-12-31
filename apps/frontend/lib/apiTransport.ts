import { API_BASE_URL } from "./apiLocation";

const FETCH_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public reason?: "duplicate-name",
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isDuplicateName(message: string): boolean {
  return message.includes("already exists for game");
}

function timedFetch(
  url: string,
  options: RequestInit = {},
  timeoutMs = FETCH_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal })
    .catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new Error(
          "Request timed out. Check the round before trying again.",
        );
      }
      if (error instanceof TypeError) {
        throw new Error(
          "We couldn’t connect. Check your signal and your round, then try again.",
        );
      }
      throw error;
    })
    .finally(() => clearTimeout(id));
}

const FRIENDLY_MESSAGES: Record<string, string | undefined> = {
  "Validation failed: name: Name must not be blank":
    "Enter your name to continue.",
  "Validation failed: host: Host name must not be blank":
    "Enter your name to continue.",
  "Only the host can activate events": "Only the host can announce an event.",
  "Only the host can end events": "Only the host can end an event.",
  "Only the host can set pubs for this game":
    "Only the host can change the pub route.",
  "Only the host can change drinks and pars":
    "Only the host can change the course.",
  "Only the host can complete this game": "Only the host can finish the round.",
  "Invalid custom event":
    "Check the event name and description, then try again.",
  "This game has ended": "This round has finished.",
  "Game is already completed": "This round has finished.",
  "Cannot submit score to completed game":
    "This round has finished, so scores can no longer be changed.",
  "Cannot activate event on completed game":
    "This round has finished, so events can no longer be started.",
  "Cannot change the course of a completed game":
    "This round has finished, so the course can no longer be changed.",
};

// Rewrites known backend messages into copy a player can act on.
function friendlyMessage(status: number, backendMessage: string): string {
  const known = Object.hasOwn(FRIENDLY_MESSAGES, backendMessage)
    ? FRIENDLY_MESSAGES[backendMessage]
    : undefined;
  if (known) return known;
  if (isDuplicateName(backendMessage)) {
    return "That name’s already taken in this round. Try another.";
  }
  if (backendMessage.includes("does not belong to game")) {
    return "You’re not in this round any more. Join again to carry on.";
  }
  if (status === 404 && /^Game `.*` not found/.test(backendMessage)) {
    return "We couldn’t find that round. Check the game code.";
  }
  if (backendMessage.includes("modified concurrently")) {
    return "Someone else updated the round at the same time. Try again.";
  }
  return backendMessage;
}

/** The backend's own message, or undefined when the body carries none. */
function backendMessage(body: string): string | undefined {
  try {
    const { message } = JSON.parse(body) as { message?: unknown };
    return typeof message === "string" && message ? message : undefined;
  } catch {
    return undefined;
  }
}

async function readError(response: Response): Promise<ApiError> {
  const { status } = response;
  const text = await response.text().catch(() => "");
  if (status >= 500) {
    return new ApiError(
      status,
      "The service is unavailable. Check your round before trying again.",
    );
  }
  const message = backendMessage(text);
  if (!message) return new ApiError(status, statusMessage(status, text));
  return new ApiError(
    status,
    friendlyMessage(status, message),
    isDuplicateName(message) ? "duplicate-name" : undefined,
  );
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) throw await readError(response);

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

function statusMessage(status: number, fallback: string): string {
  if (fallback) return fallback;
  if (status === 403) return "You don't have permission to do that";
  if (status === 404) return "Not found";
  return "Something went wrong";
}

async function fetchWithRetry<T>(
  fetchFunction: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 500,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetchFunction();
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (attempt >= maxRetries) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
    }
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  playerId?: string | null;
  baseUrl?: string;
  timeoutMs?: number;
  retries?: number;
  cache?: RequestCache;
}

export async function transportRequest<T>(
  path: string,
  {
    method = "GET",
    body,
    playerId,
    baseUrl = API_BASE_URL,
    timeoutMs,
    retries,
    cache,
  }: ApiRequestOptions = {},
): Promise<T> {
  const doFetch = async () => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (playerId) {
      headers["PubGolf-Player-Id"] = playerId;
    }
    const response = await timedFetch(
      `${baseUrl}${path}`,
      {
        method,
        headers,
        ...(cache ? { cache } : {}),
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      },
      timeoutMs,
    );
    return handleResponse<T>(response);
  };

  // Only GETs are retried: a timed-out mutation may still have succeeded
  // server-side, and repeating it can create duplicate games or consume
  // one-shot actions like the wildcard.
  return method === "GET" ? fetchWithRetry(doFetch, retries) : doFetch();
}
