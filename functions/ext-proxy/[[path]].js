// Blockaburra extension/asset proxy.
// The editor's extension library, emoji library and a few upstream assets
// are still hosted on the original project's infrastructure. Browsers only
// ever talk to Blockaburra: this function fetches the allowlisted upstream
// host server-side and returns it with CORS headers. No other hosts can be
// reached through here (fixed allowlist, no user-supplied host).
const HOSTS = {
    "extensions": "https://extensions.penguinmod.com",
    "library": "https://library.penguinmod.com",
    "storage-ext": "https://storage-ext.penguinmod.com",
    "docs": "https://docs.penguinmod.com",
    "sharkpools-extensions": "https://sharkpools-extensions.penguinmod.com",
    "dump": "https://penguinmod.com/dump",
};

export async function onRequest(context) {
    const { request, params } = context;
    const parts = (params.path || []).filter(Boolean);
    const host = HOSTS[parts[0]];
    if (!host) return new Response("Not found", { status: 404 });
    if (request.method === "OPTIONS") {
        return new Response(null, {
            status: 204,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
                "Access-Control-Allow-Headers": request.headers.get("Access-Control-Request-Headers") || "*",
            },
        });
    }
    const url = new URL(request.url);
    const upstreamUrl = `${host}/${parts.slice(1).map(encodeURIComponent).join("/")}${url.search}`;
    const headers = new Headers();
    for (const name of ["content-type", "accept", "authorization"]) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
    }
    headers.set("User-Agent", "Blockaburra-Proxy/1.0");
    const upstream = await fetch(upstreamUrl, {
        method: request.method,
        headers,
        body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
        redirect: "follow",
    });
    const responseHeaders = new Headers();
    const type = upstream.headers.get("Content-Type");
    if (type) responseHeaders.set("Content-Type", type);
    responseHeaders.set("Access-Control-Allow-Origin", "*");
    responseHeaders.set("Cache-Control", request.method === "GET"
        ? "public, max-age=3600"
        : "no-store");
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}
