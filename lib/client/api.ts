import type {
  ApiError,
  CampaignDto,
  CampaignsResponse,
  PayoutDto,
  PayoutsResponse,
  RegisterCampaignRequest,
  VerifyRequest,
  VerifyResponse,
} from "@/lib/shared/types";

export type ApiFailure = {
  ok: false;
  status: number;
  code: ApiError["error"] | "network";
  retryAfterSeconds: number | null;
};

export type ApiResult<T> = { ok: true; data: T } | ApiFailure;

async function request<T>(input: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(input, { ...init, cache: "no-store" });
    if (response.ok) {
      return { ok: true, data: (await response.json()) as T };
    }
    const body = (await response.json().catch(() => null)) as Partial<ApiError> | null;
    const retryAfter = Number(response.headers.get("Retry-After"));
    return {
      ok: false,
      status: response.status,
      code: body?.error ?? "network",
      retryAfterSeconds: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : null,
    };
  } catch {
    return { ok: false, status: 0, code: "network", retryAfterSeconds: null };
  }
}

function postJson<T>(input: string, body: unknown): Promise<ApiResult<T>> {
  return request<T>(input, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function fetchCampaigns(creator?: string): Promise<ApiResult<CampaignDto[]>> {
  const query = creator ? `?creator=${encodeURIComponent(creator)}` : "";
  const result = await request<CampaignsResponse>(`/api/campaigns${query}`);
  return result.ok ? { ok: true, data: result.data.campaigns } : result;
}

export function fetchCampaign(pda: string): Promise<ApiResult<CampaignDto>> {
  return request<CampaignDto>(`/api/campaigns/${encodeURIComponent(pda)}`);
}

export async function fetchPayouts(options: { limit?: number; campaign?: string } = {}): Promise<ApiResult<PayoutDto[]>> {
  const params = new URLSearchParams();
  if (options.limit) params.set("limit", String(options.limit));
  if (options.campaign) params.set("campaign", options.campaign);
  const query = params.size > 0 ? `?${params.toString()}` : "";
  const result = await request<PayoutsResponse>(`/api/payouts${query}`);
  return result.ok ? { ok: true, data: result.data.payouts } : result;
}

export function postVerify(body: VerifyRequest): Promise<ApiResult<VerifyResponse>> {
  return postJson<VerifyResponse>("/api/verify", body);
}

export function postRegisterCampaign(body: RegisterCampaignRequest): Promise<ApiResult<CampaignDto>> {
  return postJson<CampaignDto>("/api/campaigns", body);
}
