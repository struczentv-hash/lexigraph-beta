export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof TypeError) {
    return "Could not reach the Lexigraph API. This is usually a network, deployment, or CORS issue. Confirm that the Render API is available and allows this Cloudflare site origin.";
  }

  return error instanceof Error ? error.message : fallback;
}
