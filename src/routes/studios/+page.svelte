<script>
    import { onMount } from "svelte";
    import { PUBLIC_API_URL } from "$env/static/public";
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";
    import Project from "$lib/Project/Project.svelte";
    import ProjectApi from "../../resources/projectapi.js";

    let studios = [];
    let myStudios = [];
    let studio = null;
    let comments = [];
    let error = "";
    let notice = "";
    let username = "";
    let newTitle = "";
    let newDescription = "";
    let addProjectId = "";
    let myProjects = [];
    let query = "";
    let commentText = "";
    let inviteUsername = "";
    let editTitle = "";
    let editDescription = "";
    let editOpen = false;
    let linkCommunityId = "";
    let myCommunities = [];

    $: isManager = studio && studio.myRole === "manager";
    $: isCurator = studio && (studio.myRole === "curator" || studio.myRole === "manager");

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
        username = localStorage.getItem("username") || "";
        const params = new URLSearchParams(location.search);
        const id = params.get("id");
        query = params.get("q") || "";
        try {
            if (id) {
                studio = await ProjectApi.getStudio(id);
                editTitle = studio.title;
                editDescription = studio.description || "";
                editOpen = Boolean(studio.openToAll);
                linkCommunityId = studio.linkedCommunity ? String(studio.linkedCommunity.id) : "";
                const c = await api(`/api/v1/studios/comments?id=${studio.id}`).catch(() => ({ comments: [] }));
                comments = c.comments || [];
                if (username) {
                    const mine = await api(`/api/v1/projects/getmyprojects`).catch(() => []);
                    myProjects = (Array.isArray(mine) ? mine : []).filter((p) => !p.private);
                    const comms = await api(`/api/v1/communities/mine`).catch(() => ({ communities: [] }));
                    myCommunities = (comms.communities || []).filter((c2) => c2.myRole === "owner" || c2.myRole === "mod");
                }
            } else {
                studios = await ProjectApi.listStudios(query);
                if (username) {
                    const mine = await api(`/api/v1/studios/mine`).catch(() => ({ studios: [] }));
                    myStudios = mine.studios || [];
                }
            }
        } catch (e) { error = "Could not load studios."; }
    }
    onMount(load);
    async function act(action, payload, reload = true) {
        error = ""; notice = "";
        try { await ProjectApi.studioAction(action, payload); if (reload) await load(); }
        catch (e) { error = "That did not work: " + String(e.message || e).slice(0, 200); }
    }
    async function create() {
        if (!newTitle.trim()) return;
        try {
            const r = await ProjectApi.studioAction("create", { title: newTitle.trim(), description: newDescription.trim() });
            location.href = `/studios?id=${r.id}`;
        } catch (e) { error = "Could not create studio: " + e; }
    }
    async function saveSettings() {
        await act("update", {
            id: studio.id, title: editTitle.trim(), description: editDescription.trim(),
            openToAll: editOpen,
            linkedCommunityId: linkCommunityId ? Number(linkCommunityId) : null,
        });
        notice = "Studio settings saved.";
    }
    async function postComment() {
        if (!commentText.trim()) return;
        try {
            await api(`/api/v1/studios/comments/add`, { method: "POST", body: JSON.stringify({ id: studio.id, body: commentText.trim() }) });
            commentText = "";
            await load();
        } catch (e) { error = String(e.message || e); }
    }
    async function deleteComment(c) {
        if (!confirm("Delete this comment?")) return;
        try {
            await api(`/api/v1/studios/comments/delete`, { method: "POST", body: JSON.stringify({ commentId: c.id }) });
            await load();
        } catch (e) { error = String(e.message || e); }
    }
</script>

<svelte:head>
    <title>{studio ? `${studio.title} - Blockaburra Studio` : "Blockaburra - Studios"}</title>
    <meta name="description" content="Studios on Blockaburra: collections of projects by the community." />
    <meta property="og:title" content="Blockaburra - Studios" />
    <meta property="og:image" content="https://blockaburra.pages.dev/blockaburra-logo.svg" />
</svelte:head>

<NavigationBar />
<div class="main">
    <NavigationMargin />
    <main>
        {#if error}<p class="error">{error}</p>{/if}
        {#if notice}<p class="notice">{notice}</p>{/if}
        {#if studio}
            <p><a href="/studios">← All studios</a> · <a href="/communities">Communities</a></p>
            <h1>🎨 {studio.title}</h1>
            <p>{studio.description}</p>
            <p>Owner: <a href={`/profile?user=${studio.owner.username}`}>{studio.owner.username}</a>
               · {studio.members.length} curator(s) · {studio.followers} follower(s) · {studio.projects.length} project(s)
               {#if studio.openToAll}· open to everyone to add projects{/if}</p>
            {#if studio.linkedCommunity}
                <p class="linked">🏘️ Linked community:
                    <a href={`/community?id=${studio.linkedCommunity.id}`}>{studio.linkedCommunity.name}</a>
                    — chat and hang out there; projects live here in the studio.</p>
            {/if}
            {#if username}
                {#if studio.isFollowing}
                    <button on:click={() => act("unfollow", { id: studio.id })}>Unfollow studio</button>
                {:else}
                    <button on:click={() => act("follow", { id: studio.id })}>Follow studio</button>
                {/if}
                {#if !studio.isMember}
                    <button on:click={() => act("join", { id: studio.id })}>Become a curator</button>
                {:else if !studio.isOwner}
                    <button on:click={() => act("leave", { id: studio.id })}>Leave as curator</button>
                {/if}
            {:else}
                <p><a href="/signin">Sign in</a> to follow, curate, comment or add projects.</p>
            {/if}
            {#if studio.isOwner}
                <button on:click={() => { if (confirm("Delete this studio?")) act("delete", { id: studio.id }).then(() => location.href = "/studios"); }}>Delete studio</button>
            {/if}

            <h2>Projects</h2>
            <div class="grid">
                {#each studio.projects as project}
                    <div>
                        <Project {...project} />
                        {#if isManager || project.author.username === username}
                            <button on:click={() => { if (confirm(`Remove "${project.title}" from this studio?`)) act("removeproject", { studioID: studio.id, projectID: project.id }); }}>Remove from studio</button>
                        {/if}
                    </div>
                {:else}<p>No public projects in this studio yet.</p>{/each}
            </div>

            {#if username && (isCurator || studio.openToAll)}
                <h2>Add a project</h2>
                <p>{isManager ? "Managers can add any public project. " : ""}Pick one of your public projects, or enter a project ID.</p>
                {#if myProjects.length}
                    <select bind:value={addProjectId} aria-label="Your project">
                        <option value="">Choose one of your public projects…</option>
                        {#each myProjects as p}<option value={p.id}>{p.title}</option>{/each}
                    </select>
                {/if}
                <input bind:value={addProjectId} placeholder="Project ID" inputmode="numeric" />
                <button disabled={!addProjectId} on:click={() => act("addproject", { studioID: studio.id, projectID: Number(addProjectId) })}>Add project</button>
            {:else if username}
                <p>Become a curator above to add your projects to this studio.</p>
            {/if}

            <h2>Curators &amp; managers</h2>
            <p class="hint">Curators add their own projects. Managers also edit the studio, invite curators, remove projects and moderate comments. The owner can promote curators to managers.</p>
            {#each studio.members as m}
                <p>
                    <a href={`/profile?user=${m.username}`}>{m.username}</a>
                    <span class="role">{m.username === studio.owner.username ? "owner · manager" : m.role}</span>
                    {#if studio.isOwner && m.username !== studio.owner.username}
                        {#if m.role === "manager"}
                            <button on:click={() => act("members/role", { id: studio.id, username: m.username, role: "curator" })}>Make curator</button>
                        {:else}
                            <button on:click={() => act("members/role", { id: studio.id, username: m.username, role: "manager" })}>Make manager</button>
                        {/if}
                    {/if}
                    {#if isManager && m.username !== studio.owner.username && m.username !== username}
                        <button on:click={() => { if (confirm(`Remove ${m.username} as curator?`)) act("members/remove", { id: studio.id, username: m.username }); }}>Remove</button>
                    {/if}
                </p>
            {/each}
            {#if isManager}
                <p>
                    <input bind:value={inviteUsername} placeholder="Username to invite as curator" />
                    <button disabled={!inviteUsername.trim()} on:click={() => act("members/invite", { id: studio.id, username: inviteUsername.trim() }).then(() => inviteUsername = "")}>Invite curator</button>
                </p>
            {/if}

            {#if isManager}
                <h2>Studio settings</h2>
                <label>Title <input bind:value={editTitle} maxlength="80" /></label><br />
                <label>Description <input bind:value={editDescription} maxlength="1000" /></label><br />
                <label><input type="checkbox" bind:checked={editOpen} /> Anyone can add their own projects (open studio)</label><br />
                <label>Linked community
                    <select bind:value={linkCommunityId}>
                        <option value="">No linked community</option>
                        {#each myCommunities as c}<option value={c.id}>{c.name}</option>{/each}
                        {#if studio.linkedCommunity && !myCommunities.some((c) => c.id === studio.linkedCommunity.id)}
                            <option value={studio.linkedCommunity.id}>{studio.linkedCommunity.name} (current)</option>
                        {/if}
                    </select>
                </label>
                <p class="hint">Linking just cross-links the pages — the studio and community keep separate members and permissions. You can link a community you own or moderate. <a href="/communities">Browse communities</a></p>
                <button on:click={saveSettings}>Save settings</button>
            {/if}

            <h2>Comments</h2>
            {#if username}
                <p>
                    <input bind:value={commentText} maxlength="1000" placeholder="Say something nice about this studio…" />
                    <button disabled={!commentText.trim()} on:click={postComment}>Post comment</button>
                </p>
            {/if}
            {#each comments as c}
                <p><a href={`/profile?user=${c.username}`}>{c.username}</a>: {c.body}
                    {#if c.username === username || isManager}
                        <button on:click={() => deleteComment(c)}>Delete</button>
                    {/if}
                </p>
            {:else}<p>No comments yet.</p>{/each}
        {:else}
            <h1>🎨 Studios</h1>
            <p>Studios are collections of projects, looked after by curators and managers.
               Looking for chat instead? Head to <a href="/communities">Communities</a> — some studios link to one!</p>
            {#if myStudios.length}
                <h2>Your studios</h2>
                {#each myStudios as s}
                    <div class="studio">
                        <a href={`/studios?id=${s.id}`}><b>{s.title}</b></a>
                        <span>you're a {s.myRole} · {s.projects} project(s) · {s.followers} follower(s)</span>
                        {#if s.linkedCommunity}<span>· 🏘️ <a href={`/community?id=${s.linkedCommunity.id}`}>{s.linkedCommunity.name}</a></span>{/if}
                    </div>
                {/each}
            {/if}
            <h2>All studios</h2>
            {#each studios as s}
                <div class="studio">
                    <a href={`/studios?id=${s.id}`}><b>{s.title}</b></a>
                    <span>by {s.owner.username} · {s.members} curator(s) · {s.projects} project(s) · {s.followers} follower(s)</span>
                    {#if s.linkedCommunity}<span>· 🏘️ <a href={`/community?id=${s.linkedCommunity.id}`}>{s.linkedCommunity.name}</a></span>{/if}
                    <p>{s.description}</p>
                </div>
            {:else}
                <p>No studios found yet. {username ? "Create the first one below." : "Sign in to create one."}</p>
            {/each}
            {#if username}
                <h2>Create a studio</h2>
                <input bind:value={newTitle} maxlength="80" placeholder="Studio title" /><br />
                <input bind:value={newDescription} maxlength="1000" placeholder="Description (optional)" /><br />
                <button on:click={create}>Create studio</button>
            {:else}
                <p><a href="/signin">Sign in</a> to create or join a studio.</p>
            {/if}
        {/if}
    </main>
</div>

<style>
    * { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; }
    .main { position: absolute; left: 0; top: 0; width: 100%; }
    main { margin: 0 auto; width: min(900px, 92%); padding: 16px 0 48px; }
    .studio { padding: 12px 0; border-bottom: 1px solid rgba(0,0,0,.1); }
    .grid { display: flex; flex-wrap: wrap; gap: 8px; }
    .role { opacity: .75; font-size: .9em; margin-left: 6px; }
    .hint { opacity: .8; font-size: .92em; }
    .linked { background: rgba(0,128,128,.08); padding: 10px 12px; border-radius: 8px; }
    .error { color: #b00020; }
    .notice { color: #146c2e; }
    input, select { padding: 8px; margin: 4px 0; width: 320px; max-width: 90%; }
    input[type="checkbox"] { width: auto; }
    button { padding: 8px 16px; cursor: pointer; margin: 4px 4px 4px 0; }
</style>
