// The practice site keeps no accounts: every /api/* request goes, unchanged, to the accounts service through
// the service binding HOME. Previews and local runs have no binding.
interface Env {
  HOME?: { handle(request: Request, address: string): Promise<Response> };
}

export const onRequest = async ({ request, env }: { request: Request; env: Env }): Promise<Response> => {
  if (!env.HOME)
    return new Response(
      JSON.stringify({ error: "unavailable", message: "accounts are not available on this copy of the site" }),
      { status: 503, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } },
    );
  // Only Cloudflare sets this header here, so it is the network address of the caller.
  return env.HOME.handle(request, request.headers.get("CF-Connecting-IP") ?? "");
};
