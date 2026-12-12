<script>
    import { onMount } from "svelte";
    import { PUBLIC_API_URL } from "$env/static/public";
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";

    let communities = [];
    let mine = [];
    let query = "";
    let loading = true;
    let error = "";
    let loggedIn = false;
    let inviteCode = "";
    let showCreate = false;
    let creating = false;
    let form = { name: "", description: "", icon: "", isPublic: true };

    function token() { try { return localStorage.getItem("token") || ""; } catch { return ""; } }
    async function api(path, options = {}) {
        const res = await fetch(`${PUBLIC_API_URL}${path}`, {
            ...options,
            headers: { "Content-Type": "application/json", ...(token() ? { Authorization: `Bearer ${token()}` } : {}), ...(options.headers || {}) },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || data.error || `Request failed (${res.status})`);
        return data;
    }
    async function load() {
        loading = true; error = "";
        try {
            const data = await api(`/api/v1/communities/list?query=${encodeURIComponent(query)}`);
            communities = data.communities || [];
            if (loggedIn) {
                const m = await api(`/api/v1/communities/mine`).catch(() => ({ communities: [] }));
                mine = m.communities || [];
            }
        } catch (e) { error = String(e.message || e); }
        loading = false;
    }
    async function create() {
        creating = true; error = "";
        try {
            const data = await api(`/api/v1/communities/create`, { method: "POST", body: JSON.stringify(form) });
            location.href = `/community?id=${data.id}`;
        } catch (e) { error = String(e.message || e); creating = false; }
    }
    function joinInvite() {
        const code = inviteCode.trim().split("invite=").pop();
        if (code) location.href = `/community?invite=${encodeURIComponent(code)}`;
    }
    function iconText(c) {
        if (c.icon && !c.icon.startsWith("http")) return c.icon;
        return (c.name || "?").slice(0, 1).toUpperCase();
    }
    onMount(() => {
        loggedIn = Boolean(token());
        const invite = new URLSearchParams(location.search).get("invite");
        if (invite) { location.href = `/community?invite=${encodeURIComponent(invite)}`; return; }
        load();
    });
</script>

<svelte:head>
    <title>Communities - Blockaburra</title>
    <meta name="description" content="Join Blockaburra communities, chat in channels, and share projects with mates." />
</svelte:head>

<NavigationBar />
<div class="main">
    <NavigationMargin />
    <div class="wrap">
        <h1>Communities</h1>
        <p class="sub">Hang out, chat in channels, and share what you're making. Be kind — mods can remove messages, and there's no private messaging. Looking for project galleries? Visit <a href="/studios">Studios</a> — communities can link one as their gallery.</p>
        {#if error}<p class="error">{error}</p>{/if}

        <div class="toolbar">
            <input placeholder="Search communities…" bind:value={query} on:keydown={(e) => e.key === "Enter" && load()} />
            <button on:click={load}>Search</button>
            {#if loggedIn}
                <button class="primary" on:click={() => (showCreate = !showCreate)}>+ Create community</button>
            {:else}
                <a class="btn primary" href="/signin?redirect=/communities">Sign in to create or join</a>
            {/if}
        </div>

        {#if showCreate && loggedIn}
            <form class="card form" on:submit|preventDefault={create}>
                <h2>Create a community</h2>
                <label>Name <input required maxlength="60" bind:value={form.name} placeholder="e.g. Aussie Coders" /></label>
                <label>Description <textarea maxlength="500" rows="3" bind:value={form.description} placeholder="What's this community about?"></textarea></label>
                <label>Icon (optional — an emoji or a few letters) <input maxlength="8" bind:value={form.icon} placeholder="🦘" /></label>
                <label class="check"><input type="checkbox" bind:checked={form.isPublic} /> Public — anyone can find and join it. Untick for invite-only.</label>
                <button class="primary" disabled={creating}>{creating ? "Creating…" : "Create community"}</button>
                <p class="hint">You'll get a #general channel and a shareable invite link straight away.</p>
            </form>
        {/if}

        <div class="card invite">
            <strong>Got an invite link or code?</strong>
            <div class="row">
                <input placeholder="Paste invite link or code" bind:value={inviteCode} on:keydown={(e) => e.key === "Enter" && joinInvite()} />
                <button on:click={joinInvite}>Open invite</button>
            </div>
        </div>

        {#if mine.length}
            <h2>Your communities</h2>
            <div class="grid">
                {#each mine as c}
                    <a class="card comm" href={`/community?id=${c.id}`}>
                        <span class="icon">{#if c.icon && c.icon.startsWith("http")}<img src={c.icon} alt="" />{:else}{iconText(c)}{/if}</span>
                        <span><strong>{c.name}</strong><small>{c.memberCount} member{c.memberCount === 1 ? "" : "s"} · {c.myRole}</small>
                        {#if c.description}<small class="desc">{c.description}</small>{/if}</span>
                    </a>
                {/each}
            </div>
        {/if}

        <h2>Discover public communities</h2>
        {#if loading}
            <p>Loading…</p>
        {:else if communities.length === 0}
            <p>No public communities yet{query ? " match that search" : ""}. {loggedIn ? "Create the first one!" : "Sign in and create the first one!"}</p>
        {:else}
            <div class="grid">
                {#each communities as c}
                    <a class="card comm" href={`/community?id=${c.id}`}>
                        <span class="icon">{#if c.icon && c.icon.startsWith("http")}<img src={c.icon} alt="" />{:else}{iconText(c)}{/if}</span>
                        <span><strong>{c.name}</strong><small>{c.memberCount} member{c.memberCount === 1 ? "" : "s"} · by {c.owner.username}{c.isMember ? " · joined" : ""}</small>
                        {#if c.description}<small class="desc">{c.description}</small>{/if}</span>
                    </a>
                {/each}
            </div>
        {/if}
    </div>
</div>

<style>
    .main { min-height: 100vh; }
    .wrap { max-width: 960px; margin: 0 auto; padding: 16px; font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; }
    h1 { color: #0a5c66; margin-bottom: 4px; }
    :global(body.dark-mode) h1 { color: #7fd4dc; }
    .sub { opacity: .85; }
    .toolbar, .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin: 14px 0; }
    .toolbar input, .row input { flex: 1; min-width: 180px; }
    input, textarea { padding: 9px 11px; border-radius: 8px; border: 1px solid #b9cdd1; font: inherit; box-sizing: border-box; width: 100%; }
    .toolbar input, .row input { width: auto; }
    button, .btn { padding: 9px 14px; border-radius: 8px; border: 1px solid #0e7c86; background: transparent; color: #0a5c66; font-weight: bold; cursor: pointer; text-decoration: none; }
    :global(body.dark-mode) button, :global(body.dark-mode) .btn { color: #7fd4dc; }
    .primary { background: #0e7c86; color: white !important; }
    .primary:hover { background: #0a5c66; }
    .card { border: 1px solid #cfdde0; border-radius: 12px; padding: 14px; margin: 12px 0; background: rgba(14,124,134,.04); }
    .form label { display: block; margin: 10px 0; font-weight: bold; }
    .form label input, .form label textarea { margin-top: 4px; font-weight: normal; }
    .check { font-weight: normal !important; }
    .check input { width: auto; }
    .hint, small { opacity: .8; }
    .error { background: #ffe3e3; color: #8a1111; padding: 10px; border-radius: 8px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
    .comm { display: flex; gap: 12px; align-items: flex-start; text-decoration: none; color: inherit; margin: 0; }
    .comm:hover { border-color: #e08a2e; }
    .comm small { display: block; margin-top: 2px; }
    .desc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .icon { flex: 0 0 48px; width: 48px; height: 48px; border-radius: 14px; background: linear-gradient(135deg,#0e7c86,#3d9970); color: white; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: bold; overflow: hidden; }
    .icon img { width: 100%; height: 100%; object-fit: cover; }
    @media (max-width: 640px) { .grid { grid-template-columns: 1fr; } }
</style>
