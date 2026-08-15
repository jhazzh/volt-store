/**
 * Dev-only: reports which Supabase project this server is actually connected
 * to, so the E2E guard can check the server's target rather than trusting a
 * file the test process happens to read. `npm run dev:prod` loads
 * .env.prod.local into the server alone, so the two can disagree.
 *
 * Returns 404 in production, so it does not exist on a deployed build.
 * Exposes only a hostname — never a key.
 * @return {Promise<Response>} { supabaseHost } in dev, 404 in production
 */
export async function GET(): Promise<Response> {
  if (process.env.NODE_ENV === "production") {
    return new Response(null, { status: 404 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) {
    return Response.json({ error: "NEXT_PUBLIC_SUPABASE_URL unset" }, { status: 500 });
  }

  return Response.json({ supabaseHost: new URL(url).hostname });
}
