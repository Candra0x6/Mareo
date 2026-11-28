import { ZodError } from "zod";
import type { ApiError, ApiErrorCode } from "../shared/types";
import { ConfigError } from "./env";
import { ChainUnavailableError } from "./chain";

export function json<T>(body: T, status = 200, headers?: Record<string, string>): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export function apiError(code: ApiErrorCode, status: number, details?: string[], headers?: Record<string, string>): Response {
  const body: ApiError = details ? { error: code, details } : { error: code };
  return json(body, status, headers);
}

export function invalidInput(error: ZodError): Response {
  return apiError("invalid_input", 400, error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`));
}

export function handleFailure(error: unknown): Response {
  if (error instanceof ConfigError) {
    console.error(`[config] ${error.message}`);
    return apiError("server_misconfigured", 500);
  }
  if (error instanceof ChainUnavailableError) {
    console.error(`[chain] ${error.message}`);
    return apiError("chain_unavailable", 502);
  }
  console.error(`[error] ${error instanceof Error ? error.message : "unknown"}`);
  return apiError("chain_unavailable", 502);
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
