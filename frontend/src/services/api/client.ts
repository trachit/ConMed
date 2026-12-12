import type { AssistantMode } from "../../types";

interface EndpointMap {
  symptoms: { path: "/api/conDET"; field: "symptoms" };
  treatment: { path: "/api/conEX"; field: "treatment" };
  terminology: { path: "/api/conJARG"; field: "jargon" };
}

type SupportedMode = keyof EndpointMap;

interface BackendResponse {
  response: string;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
const TIMEOUT_MS = 60_000;

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

export async function requestAssistant(
  mode: AssistantMode,
  prompt: string,
): Promise<string> {
  if (mode === "general") {
    throw new ApiError("The configured backend does not provide a general chat endpoint.");
  }

  const request = getEndpoint(mode);
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}${request.path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [request.field]: prompt }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new ApiError(`The service returned an error (${response.status}).`, response.status);
    }

    const data = (await response.json()) as BackendResponse;
    if (typeof data.response !== "string" || !data.response.trim()) {
      throw new ApiError("The service returned an empty response.");
    }
    return data.response;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) {
      throw new ApiError("The request timed out. Please try again.");
    }
    throw new ApiError("Could not reach the service. Check your connection and try again.");
  } finally {
    window.clearTimeout(timeout);
  }
}

function getEndpoint(mode: SupportedMode): EndpointMap[SupportedMode] {
  switch (mode) {
    case "symptoms":
      return { path: "/api/conDET", field: "symptoms" };
    case "treatment":
      return { path: "/api/conEX", field: "treatment" };
    case "terminology":
      return { path: "/api/conJARG", field: "jargon" };
  }
}
