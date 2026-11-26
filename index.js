export default {
  async fetch(request) {
    const reqHeaders = request.headers.get("Access-Control-Request-Headers");
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": reqHeaders || "Content-Type, Authorization, HTTP-Referer, X-Title",
      "Access-Control-Max-Age": "86400",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const TARGET_BASE = "https://tokenharbor.ai";
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "");

    if (!pathname) {
      return new Response(JSON.stringify({ status: "OK", message: "Proxy aktif" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    try {
      const path = pathname.startsWith("/v1") ? pathname : `/v1${pathname}`;
      const targetUrl = `${TARGET_BASE}${path}${url.search}`;

      const headers = new Headers();
      const auth = request.headers.get("Authorization");
      if (auth) headers.set("Authorization", auth);
      headers.set("Content-Type", "application/json");
      headers.set("User-Agent", "Mozilla/5.0");

      const response = await fetch(targetUrl, {
        method: request.method,
        headers,
        body: request.method !== "GET" && request.method !== "HEAD" ? request.body : undefined,
      });

      const newHeaders = new Headers(response.headers);
      Object.entries(corsHeaders).forEach(([k, v]) => newHeaders.set(k, v));

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: newHeaders,
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  },
};
