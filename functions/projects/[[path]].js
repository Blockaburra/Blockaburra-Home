// Blockaburra editor on the main domain (Scratch-style URLs):
//   /projects/editor          -> new project in the editor
//   /projects/<id>/editor     -> existing project in the editor
//   /projects/<id>            -> project page
// The editor itself is still built/deployed as its own Pages project
// (blockaburra-editor.pages.dev, which keeps working directly); this
// function proxies its HTML/assets so the editor runs on this origin.
// That also means the editor can read Home's localStorage login token,
// which is what makes private autosave + Share possible.
// Editor asset URLs are relative (js/..., static/...), so the HTML gets
// a <base href="/projects/editor">: relative assets then resolve under
// /projects/ (proxied below) no matter how deep the page URL is, and
// hash links stay on the editor page.
const EDITOR_ORIGIN = "https://blockaburra-editor.pages.dev";
const ASSET_PREFIXES = new Set(["js", "static", "images"]);
const ASSET_FILES = new Set([
    "addons.html", "credits.html", "embed.html", "editor.html", "fullscreen.html", "index.html",
    "playground.html", "manifest.webmanifest", "sw.js", "favicon.ico"
]);

async function proxyEditor(pathname, search, request) {
    const upstream = await fetch(`${EDITOR_ORIGIN}${pathname}${search}`, {
        method: request.method,
        headers: { "User-Agent": request.headers.get("User-Agent") || "Blockaburra" },
        redirect: "follow"
    });
    const headers = new Headers();
    const type = upstream.headers.get("Content-Type");
    if (type) headers.set("Content-Type", type);
    // Hashed editor bundles are immutable; everything else revalidates.
    headers.set("Cache-Control", pathname.startsWith("/js/")
        ? "public, max-age=31536000, immutable"
        : (upstream.headers.get("Cache-Control") || "public, max-age=0, must-revalidate"));
    return new Response(upstream.body, { status: upstream.status, headers });
}

export async function onRequest(context) {
    const { request, params } = context;
    const url = new URL(request.url);
    const parts = (params.path || []).filter(Boolean);

    if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method not allowed", { status: 405 });
    }

    const isEditorPage =
        (parts.length === 1 && parts[0] === "editor") ||
        (parts.length === 2 && /^\d+$/.test(parts[0]) && parts[1] === "editor");
    // Non-existent (or private-without-access) project in the editor:
    // friendly Blockaburra page with the kookaburra, instead of the old
    // penguin "No Project Found" editor project. A signed-in owner of a
    // private project is checked in-page with their login token first.
    if (parts.length === 2 && /^\d+$/.test(parts[0]) && parts[1] === "editor" &&
        !url.searchParams.get("bauth") && !url.searchParams.get("bbok")) {
        let exists = false;
        try {
            const check = await fetch(
                `https://blockaburra-api.blockaburra.workers.dev/api/v1/projects/getproject?projectID=${parts[0]}`);
            exists = check.ok;
        } catch {}
        if (!exists) {
            const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Project not found - Blockaburra</title>
<link rel="icon" type="image/svg+xml" href="/blockaburra-logo.svg">
<style>body{font-family:system-ui,sans-serif;text-align:center;padding:48px 16px;color:#17323a;background:#fff8ec}
img{width:180px;height:180px}h1{color:#0e7c86}a{color:#0e7c86;font-weight:bold}
.links a{display:inline-block;margin:8px;padding:12px 20px;border:2px solid #0e7c86;border-radius:12px;text-decoration:none}
#checking{opacity:.7}</style></head><body>
<img src="/blockaburra-logo.svg" alt="Blockaburra kookaburra">
<h1>This project couldn't be found on Blockaburra</h1>
<p>It may be private, removed, or the link might be wrong.</p>
<p id="checking"></p>
<p class="links"><a href="/">🏠 Blockaburra home</a><a href="/mystuff">My Stuff</a><a href="/search">Search projects</a></p>
<script>
(async () => {
  const token = localStorage.getItem("token");
  if (!token) return;
  document.getElementById("checking").textContent = "Checking if this is one of your private projects…";
  try {
    const res = await fetch("https://blockaburra-api.blockaburra.workers.dev/api/v1/projects/getproject?projectID=${parts[0]}",
      { headers: { Authorization: "Bearer " + token } });
    if (res.ok) { location.replace(location.pathname + "?bbok=1"); return; }
  } catch {}
  document.getElementById("checking").textContent = "";
})();
</script></body></html>`;
            return new Response(html, { status: 404, headers: {
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "public, max-age=0, must-revalidate" } });
        }
    }

    if (isEditorPage) {
        const upstream = await fetch(`${EDITOR_ORIGIN}/editor.html`, {
            headers: { "User-Agent": request.headers.get("User-Agent") || "Blockaburra" },
            redirect: "follow"
        });
        if (!upstream.ok) return new Response("Editor unavailable", { status: 502 });
        let html = await upstream.text();
        html = html.replace(/<head>/i, '<head><base href="/projects/editor">');
        return new Response(html, {
            status: 200,
            headers: {
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "public, max-age=0, must-revalidate"
            }
        });
    }

    // /projects/<id> -> the project page (Scratch-style short link).
    if (parts.length === 1 && /^\d+$/.test(parts[0])) {
        return Response.redirect(`${url.origin}/project?id=${parts[0]}`, 302);
    }

    if (parts.length >= 1 && (ASSET_PREFIXES.has(parts[0]) ||
        (parts.length === 1 && ASSET_FILES.has(parts[0])))) {
        return proxyEditor(`/${parts.join("/")}`, url.search, request);
    }

    // Anything else under /projects/ is not the editor; let Pages serve
    // its normal static/404 handling.
    return context.next();
}
