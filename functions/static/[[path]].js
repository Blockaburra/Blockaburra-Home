// The editor references some assets by absolute /static/... paths
// (blocks media, extension files). Home itself serves nothing under
// /static/, so proxy those to the editor deployment. This keeps them
// same-origin when the editor runs at /projects/editor.
const EDITOR_ORIGIN = "https://blockaburra-editor.pages.dev";

export async function onRequest(context) {
    const { request, params } = context;
    if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method not allowed", { status: 405 });
    }
    const url = new URL(request.url);
    const parts = (params.path || []).filter(Boolean);
    const upstream = await fetch(`${EDITOR_ORIGIN}/static/${parts.join("/")}${url.search}`, {
        method: request.method,
        headers: { "User-Agent": request.headers.get("User-Agent") || "Blockaburra" },
        redirect: "follow"
    });
    const headers = new Headers();
    const type = upstream.headers.get("Content-Type");
    if (type) headers.set("Content-Type", type);
    headers.set("Cache-Control", upstream.headers.get("Cache-Control") || "public, max-age=86400");
    return new Response(upstream.body, { status: upstream.status, headers });
}
