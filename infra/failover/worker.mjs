// Deploy as a Worker ROUTE over the existing Tunnel DNS, never a Custom Domain.
const PUBLIC_HOST = "grindboard.app";
const BACKUP_HOST = "grindboard-five.vercel.app";
const GATEWAY_FAILURES = new Set([502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 530]);

export function createRouter({ fetcher = fetch, now = Date.now, probeTimeout = 1500,
  collegeTimeout = 5000, backupTimeout = 10000 } = {}) {
  // Only health metadata, never requests, cookies or personal responses.
  // Best effort per-isolate state; this is not a globally coordinated monitor.
  let healthy = true;
  let nextProbe = 0;
  let recoverySuccesses = 0;
  let pendingProbe;

  async function boundedFetch(request, timeout) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    request.signal.addEventListener("abort", abort, { once: true });
    if (request.signal.aborted) abort();
    const timer = setTimeout(abort, timeout);
    try {
      return await fetcher(request, {
        signal: controller.signal,
        redirect: "manual",
        cf: { cacheTtlByStatus: { "100-599": -1 }, cacheEverything: false },
      });
    } finally {
      clearTimeout(timer);
      request.signal.removeEventListener("abort", abort);
    }
  }

  function markFailed() {
    healthy = false;
    recoverySuccesses = 0;
    nextProbe = now() + 10000;
  }

  async function collegeHealthy() {
    if (pendingProbe) return pendingProbe;
    if (now() < nextProbe) return healthy;
    pendingProbe = (async () => {
      let success = false;
      try {
        // No browser credentials or query strings; existing static app asset.
        const response = await boundedFetch(new Request(`https://${PUBLIC_HOST}/icon.svg`, {
          method: "HEAD", headers: { "Cache-Control": "no-cache" },
        }), probeTimeout);
        success = response.status === 200 &&
          /^image\/svg\+xml(?:;|$)/i.test(response.headers.get("content-type") ?? "");
        await response.body?.cancel();
      } catch { /* The app or tunnel is unavailable; choose the backup. */ }
      if (!success) markFailed();
      else {
        if (!healthy && ++recoverySuccesses >= 2) healthy = true;
        nextProbe = now() + 5000;
      }
      return healthy;
    })();
    try { return await pendingProbe; }
    finally { pendingProbe = undefined; }
  }

  function canReplay(request, url) {
    // These GET endpoints consume one-time auth codes or change session cookies.
    return ["GET", "HEAD"].includes(request.method) &&
      !/^\/auth(?:\/|$)/.test(url.pathname) &&
      !/(?:^|;\s*)sb-/.test(request.headers.get("cookie") ?? "") &&
      !request.headers.has("authorization") &&
      !request.headers.has("next-action") && !request.headers.has("upgrade");
  }

  function unavailable(request) {
    const body = JSON.stringify({ error: "The request could not be confirmed. Refresh to check your current state before trying again." });
    return new Response(request.method === "HEAD" ? null : body, {
      status: 503,
      headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store", "Retry-After": "10" },
    });
  }

  function outgoing(request, backup) {
    const url = new URL(request.url);
    const headers = new Headers(request.headers);
    // Keep Origin unchanged: the application's canonical-origin guard must pass.
    // Discard client-supplied forwarding headers; establish them at this boundary.
    for (const name of ["host", "forwarded", "x-forwarded-host", "x-forwarded-proto",
      "x-forwarded-for", "x-real-ip", "x-grindboard-origin"]) headers.delete(name);
    headers.set("X-Forwarded-Host", PUBLIC_HOST);
    headers.set("X-Forwarded-Proto", "https");
    if (backup) url.hostname = BACKUP_HOST;
    return new Request(url, new Request(request, { headers, redirect: "manual" }));
  }

  function responseForBrowser(response, origin, request) {
    // Rebuild without reading a potentially large/streaming response body.
    // Headers copy retains separate Set-Cookie entries in the Workers runtime.
    const result = new Response(response.body, response);
    result.headers.set("X-Grindboard-Origin", origin);
    const location = result.headers.get("location");
    if (location) {
      try {
        const url = new URL(location, request.url);
        if (url.hostname === BACKUP_HOST) {
          url.hostname = PUBLIC_HOST;
          url.protocol = "https:";
          result.headers.set("Location", url.href);
        }
      } catch { /* Preserve an upstream malformed Location rather than follow it. */ }
    }
    // No personal or authentication response may be cached at this boundary.
    if (!new URL(request.url).pathname.startsWith("/_next/static/") ||
        result.headers.has("set-cookie") || request.headers.has("authorization")) {
      result.headers.set("Cache-Control", "private, no-store, max-age=0");
    }
    return result;
  }

  return {
    async fetch(request, env = {}) {
      const url = new URL(request.url);
      if (![PUBLIC_HOST, `www.${PUBLIC_HOST}`].includes(url.hostname))
        return new Response("Unknown host", { status: 421 });
      if (url.hostname !== PUBLIC_HOST || url.protocol !== "https:") {
        if (!["GET", "HEAD"].includes(request.method))
          return new Response("Open https://grindboard.app before submitting this request.", {
            status: 421, headers: { "Cache-Control": "no-store" },
          });
        url.hostname = PUBLIC_HOST;
        url.protocol = "https:";
        return new Response(null, { status: 308, headers: { Location: url.href, "Cache-Control": "no-store" } });
      }
      // Safe default while application/Auth configuration is being prepared.
      if (env.ENABLE_FAILOVER !== "true") return fetcher(request);
      if (request.headers.has("upgrade"))
        return new Response("Protocol upgrade is not supported by this application router.", { status: 501 });
      const primary = await collegeHealthy();
      if (primary) {
        try {
          const response = await boundedFetch(outgoing(request, false), collegeTimeout);
          if (!GATEWAY_FAILURES.has(response.status))
            return responseForBrowser(response, "college", request);
          markFailed();
          if (!canReplay(request, url)) return responseForBrowser(response, "college", request);
          // A failed response can have refreshed cookies. Never discard/replay it.
          if (response.headers.has("set-cookie")) return responseForBrowser(response, "college", request);
          await response.body?.cancel();
        } catch {
          markFailed();
          if (!canReplay(request, url) || request.signal.aborted) return unavailable(request);
        }
      }
      // Mutations are sent only once, to the origin selected BEFORE forwarding.
      try {
        const response = await boundedFetch(outgoing(request, true), backupTimeout);
        return responseForBrowser(response, "vercel", request);
      } catch { return unavailable(request); }
    },
  };
}

export default createRouter();
