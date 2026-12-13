import type { AssistantMode, Profile } from "../../types";

interface EndpointMap {
  general: { path: "/api/chat"; field: "question" };
  symptoms: { path: "/api/conDET"; field: "symptoms" };
  treatment: { path: "/api/conEX"; field: "treatment" };
  terminology: { path: "/api/conJARG"; field: "jargon" };
}

interface BackendResponse {
  response: string;
  urgent?: boolean;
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
  profile: Profile,
): Promise<BackendResponse> {
  const request = getEndpoint(mode);
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}${request.path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        [request.field]: prompt,
        native_language: profile.language,
        country: profile.country || undefined,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let message = `The service returned an error (${response.status}).`;
      try {
        const errorData: unknown = await response.json();
        if (
          errorData &&
          typeof errorData === "object" &&
          "detail" in errorData &&
          typeof errorData.detail === "string"
        ) {
          message = errorData.detail;
        }
      } catch {
        // Keep the generic HTTP error if the server response is not JSON.
      }
      throw new ApiError(message, response.status);
    }

    const data: unknown = await response.json();
    if (
      !data ||
      typeof data !== "object" ||
      !("response" in data) ||
      typeof data.response !== "string" ||
      !data.response.trim()
    ) {
      throw new ApiError("The service returned an empty response.");
    }
    return {
      response: data.response,
      urgent: "urgent" in data && data.urgent === true,
    };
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

function getEndpoint(mode: AssistantMode): EndpointMap[AssistantMode] {
  switch (mode) {
    case "general":
      return { path: "/api/chat", field: "question" };
    case "symptoms":
      return { path: "/api/conDET", field: "symptoms" };
    case "treatment":
      return { path: "/api/conEX", field: "treatment" };
    case "terminology":
      return { path: "/api/conJARG", field: "jargon" };
  }
}
