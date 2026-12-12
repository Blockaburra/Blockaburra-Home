<script>
    import { onMount } from "svelte";
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";
    import ProjectApi from "../../resources/projectapi.js";
    import { PUBLIC_API_URL, PUBLIC_STUDIO_URL } from "$env/static/public";

    let id = "";
    let project = null;
    let comments = [];
    let error = "";
    let commentText = "";
    let username = "";
    let busy = false;
    let me = null; // signed-in user (for the delete button)
    let playerWrap;
    let reaction = { loved: false, voted: false, favourited: false };
    let counts = { loves: 0, votes: 0, favourites: 0 };
    let inCommunities = [];
    let inStudios = [];
    let myCommunities = [];
    let myStudios = [];
    let shareCommunityId = "";
    let shareStudioId = "";
    let shareNotice = "";
    $: canDelete = Boolean(project && me && (
        me.username === project.author.username ||
        me.admin === true ||
        (me.permissions || []).includes("delete_projects")
    ));

    async function load() {
        const params = new URLSearchParams(location.search);
        id = params.get("id") || "";
        username = localStorage.getItem("username") || "";
        const token = localStorage.getItem("token") || "";
        if (token) {
            fetch(`${PUBLIC_API_URL}/api/v1/users/userfromcode`, {
                headers: { Authorization: `Bearer ${token}` },
            }).then((r) => r.json()).then((j) => { if (!j.error) me = j; }).catch(() => {});
        }
        if (!id) { error = "No project ID given."; return; }
        try {
            project = await ProjectApi.getProjectMeta(id);
            counts = { loves: project.loves || 0, votes: project.votes || 0, favourites: project.favourites || 0 };
            comments = await ProjectApi.getComments(id).catch(() => []);
            loadReactions();
            loadSharing();
        } catch {
            error = "Project not found. It may be private, removed, or the link is wrong.";
        }
    }
    onMount(load);

    function authHeaders() {
        const token = localStorage.getItem("token") || "";
        return token ? { Authorization: `Bearer ${token}` } : {};
    }
    async function loadReactions() {
        try {
            const client = new ProjectApi(localStorage.getItem("token") || "", username);
            const states = await client.getVoteStates(project.id);
            reaction = { loved: Boolean(states.loved), voted: Boolean(states.voted), favourited: Boolean(states.favourited) };
            if (typeof states.loves === "number") counts = { loves: states.loves, votes: states.votes, favourites: states.favourites };
        } catch {}
    }
    async function react(kind) {
        if (!username) { location.href = "/signin"; return; }
        const key = kind === "love" ? "loved" : kind === "vote" ? "voted" : "favourited";
        try {
            const client = new ProjectApi(localStorage.getItem("token") || "", username);
            const result = await client.toggleVoteProject(project.id, kind, !reaction[key]);
            reaction = { ...reaction, [key]: result && typeof result.active === "boolean" ? result.active : !reaction[key] };
            if (result && typeof result.loves === "number")
                counts = { loves: result.loves, votes: result.votes, favourites: result.favourites };
            else await loadReactions();
        } catch (e) { alert("That did not work: " + e); }
    }
    async function loadSharing() {
        try {
            const res = await fetch(`${PUBLIC_API_URL}/api/v1/projects/communities?projectId=${project.id}`, { headers: authHeaders() });
            if (res.ok) { const data = await res.json(); inCommunities = data.communities || []; inStudios = data.studios || []; }
        } catch {}
        if (!username) return;
        try {
            const res = await fetch(`${PUBLIC_API_URL}/api/v1/communities/mine`, { headers: authHeaders() });
            if (res.ok) myCommunities = (await res.json()).communities || [];
        } catch {}
        try {
            const sres = await fetch(`${PUBLIC_API_URL}/api/v1/studios/mine`, { headers: authHeaders() });
            myStudios = sres.ok ? ((await sres.json()).studios || []) : [];
        } catch {}
    }
    async function shareToBoth() {
        const done = [];
        try {
            if (shareCommunityId) {
                const res = await fetch(`${PUBLIC_API_URL}/api/v1/communities/projects/add`, {
                    method: "POST", headers: { "Content-Type": "application/json", ...authHeaders() },
                    body: JSON.stringify({ communityId: Number(shareCommunityId), projectID: project.id }),
                });
                if (!res.ok) throw new Error("community share failed");
                done.push("community");
            }
            if (shareStudioId) {
                await ProjectApi.studioAction("addproject", { studioID: Number(shareStudioId), projectID: project.id });
                done.push("studio");
            }
            shareNotice = done.length ? `Shared to ${done.join(" and ")}!` : "";
            await loadSharing();
        } catch (e) { alert("Could not share: " + e.message); }
    }
    async function shareToCommunity() {
        if (!shareCommunityId) return;
        try {
            const res = await fetch(`${PUBLIC_API_URL}/api/v1/communities/projects/add`, {
                method: "POST",
                headers: { "Content-Type": "application/json", ...authHeaders() },
                body: JSON.stringify({ communityId: Number(shareCommunityId), projectID: project.id }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || data.error || res.status);
            shareNotice = "Shared to that community!";
            await loadSharing();
        } catch (e) { alert("Could not share: " + e.message); }
    }
    async function shareToStudio() {
        if (!shareStudioId) return;
        try {
            await ProjectApi.studioAction("addproject", { studioID: Number(shareStudioId), projectID: project.id });
            shareNotice = "Added to that studio!";
            await loadSharing();
        } catch (e) { alert("Could not add to studio: " + e); }
    }
    function fullscreenPlayer() {
        if (playerWrap && playerWrap.requestFullscreen) playerWrap.requestFullscreen().catch(() => {});
    }
    async function openEditor(remix) {
        if (!project) return;
        busy = true;
        try {
            const url = await ProjectApi.editorUrlForProject(project.id, project.private);
            location.href = url;
        } catch (e) { alert("Could not open the editor: " + e); busy = false; }
    }
    async function download() {
        if (!project) return;
        busy = true;
        try {
            const data = await ProjectApi.downloadProject(project.id);
            const blob = new Blob([data]);
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `${String(project.title || "project").replace(/[^A-Za-z0-9 _-]/g, "") || "project"}.pmp`;
            a.click();
            URL.revokeObjectURL(a.href);
        } catch (e) { alert("Download failed: " + e); }
        busy = false;
    }
    async function deleteProject() {
        if (!project || !canDelete) return;
        const ownerNote = me.username === project.author.username
            ? "This permanently deletes your project, its files and its comments."
            : `This permanently deletes ${project.author.username}'s project, its files and its comments. Staff deletions are audit-logged.`;
        if (!confirm(`Delete "${project.title}"? ${ownerNote} This cannot be undone.`)) return;
        busy = true;
        try {
            const res = await fetch(`${PUBLIC_API_URL}/api/v1/projects/hardDeleteProject`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
                },
                body: JSON.stringify({ projectID: project.id }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || data.error || `Request failed (${res.status})`);
            alert("Project deleted.");
            location.href = me.username === project.author.username ? "/mystuff" : "/search";
        } catch (e) { alert("Could not delete project: " + e.message); busy = false; }
    }
    async function postComment() {
        if (!commentText.trim()) return;
        try {
            const c = await ProjectApi.addComment(project.id, commentText.trim());
            comments = [...comments, c];
            commentText = "";
        } catch (e) { alert("Could not post comment. Are you signed in? " + e); }
    }
    async function removeComment(c) {
        if (!confirm("Delete this comment?")) return;
        try {
            await ProjectApi.deleteComment(c.id);
            comments = comments.filter((x) => x.id !== c.id);
        } catch (e) { alert("Could not delete comment: " + e); }
    }
</script>

<svelte:head>
    <title>{project ? `${project.title} - Blockaburra` : error ? "Project not found - Blockaburra" : "Project - Blockaburra"}</title>
    <meta name="description" content={project ? `View ${project.title} on Blockaburra.` : "View a project on Blockaburra."} />
    <meta property="og:title" content={project ? project.title : "Blockaburra project"} />
    <meta property="og:image" content="https://blockaburra.pages.dev/blockaburra-logo.svg" />
</svelte:head>

<NavigationBar />
<div class="main">
    <NavigationMargin />
    <main>
        {#if error}
            <div style="text-align:center;padding:32px 16px">
                <img src="/blockaburra-logo.svg" alt="Blockaburra kookaburra" style="width:160px;height:160px" />
                <h1>This project couldn't be found on Blockaburra</h1>
                <p>{error}</p>
                <p>
                    <a href="/">🏠 Blockaburra home</a> ·
                    <a href="/mystuff">My Stuff</a> ·
                    <a href="/search">Search projects</a>
                </p>
            </div>
        {:else if !project}
            <p>Loading project…</p>
        {:else}
            <h1>{project.title}</h1>
            <p>
                by <a href={`/profile?user=${project.author.username}`}>{project.author.username}</a>
                {#if project.private} · <b>Private</b>{/if}
                {#if project.featured} · <b>Featured</b>{/if}
                {#if project.remix} · Remix of <a href={`/project?id=${project.remix}`}>#{project.remix}</a>{/if}
            </p>
            <div class="player-wrap" bind:this={playerWrap}>
                <iframe class="player" title={`Play ${project.title}`}
                    src={`/projects/embed.html#${project.id}`}
                    allow="fullscreen; autoplay" allowfullscreen></iframe>
            </div>
            <div class="player-bar">
                <span>Press the green flag in the player to run it.</span>
                <button on:click={fullscreenPlayer}>⛶ Fullscreen</button>
            </div>
            <div class="reactions">
                <button class:active={reaction.loved} on:click={() => react("love")} title="Like this project">♥ Like · {counts.loves}</button>
                <button class:active={reaction.voted} on:click={() => react("vote")} title="Vote to feature this project">★ Vote to feature · {counts.votes}</button>
                <button class:active={reaction.favourited} on:click={() => react("favourite")} title="Favourite this project">☆ Favourite · {counts.favourites}</button>
                <span>👁 {project.views || 0} views</span>
            </div>
            {#if project.instructions}<h2>Instructions</h2><p>{project.instructions}</p>{/if}
            {#if project.notes}<h2>Notes and credits</h2><p>{project.notes}</p>{/if}
            <div class="actions">
                <button disabled={busy} on:click={() => openEditor(false)}>Open in editor</button>
                <button disabled={busy} on:click={() => openEditor(true)}>Remix</button>
                <button disabled={busy} on:click={download}>Download project</button>
                <a href={`/search?q=remixes:${project.id}`}>See remixes</a>
                <a href={`/report?type=project&id=${project.id}`}>Report</a>
                {#if canDelete}
                    <button class="danger" disabled={busy} on:click={deleteProject}>Delete project</button>
                {/if}
            </div>
            <p class="hint">Remix opens the project in the editor; press Remix there and your copy autosaves privately to your account, credited as a remix of this project. Press Share in the editor when you want everyone to see it.</p>

            {#if inCommunities.length || inStudios.length}
                <h2>Shared in</h2>
                <p>
                    {#each inCommunities as c}<a class="chip" href={`/community?id=${c.id}`}>🏘️ {c.name}</a> {/each}
                    {#each inStudios as st}<a class="chip" href={`/studios?id=${st.id}`}>🎨 {st.title}</a> {/each}
                </p>
            {/if}
            {#if username && project.author.username === username && !project.private}
                <h2>Share this project</h2>
                {#if shareNotice}<p class="notice">{shareNotice}</p>{/if}
                <p class="hint">Pick a community, a studio, or both — one share does the lot.</p>
                {#if myCommunities.length}
                    <div class="share-row">
                        <select bind:value={shareCommunityId} aria-label="Community">
                            <option value="">🏘️ Choose a community…</option>
                            {#each myCommunities as c}<option value={c.id}>{c.name}</option>{/each}
                        </select>
                    </div>
                {:else}
                    <p><a href="/communities">Join a community</a> to share this project there.</p>
                {/if}
                {#if myStudios.length}
                    <div class="share-row">
                        <select bind:value={shareStudioId} aria-label="Studio">
                            <option value="">🎨 Choose a studio…</option>
                            {#each myStudios as st}<option value={st.id}>{st.title}</option>{/each}
                        </select>
                    </div>
                {:else}
                    <p><a href="/studios">Join or create a studio</a> to add this project to a gallery.</p>
                {/if}
                {#if myCommunities.length || myStudios.length}
                    <div class="share-row">
                        <button disabled={!shareCommunityId && !shareStudioId} on:click={shareToBoth}>Share project</button>
                    </div>
                {/if}
            {/if}

            <h2>Comments</h2>
            {#each comments as c}
                <div class="comment">
                    <b><a href={`/profile?user=${c.author}`}>{c.author}</a></b>
                    <span>{c.body}</span>
                    {#if username && (c.author === username || project.author.username === username || (me && (me.admin || me.isMod || (me.permissions || []).includes("delete_comments"))))}
                        <button class="small" on:click={() => removeComment(c)}>Delete</button>
                    {/if}
                </div>
            {:else}
                <p>No comments yet.</p>
            {/each}
            {#if username}
                <div class="comment-form">
                    <input bind:value={commentText} maxlength="1000" placeholder="Add a comment…" />
                    <button on:click={postComment}>Post</button>
                </div>
            {:else}
                <p><a href="/signin">Sign in</a> to comment.</p>
            {/if}
        {/if}
    </main>
</div>

<style>
    * { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; }
    .main { position: absolute; left: 0; top: 0; width: 100%; min-width: 1000px; }
    main { margin: 0 20%; width: 60%; padding: 16px 0 48px; }
    .thumb { width: 480px; max-width: 100%; border-radius: 8px; border: 1px solid rgba(0,0,0,.15); }
    .player-wrap { width: 640px; max-width: 100%; aspect-ratio: 4 / 3.35; background: #111; border-radius: 10px; overflow: hidden; }
    .player-wrap:fullscreen { width: 100%; height: 100%; aspect-ratio: auto; }
    .player { width: 100%; height: 100%; border: 0; display: block; }
    .player-bar { display: flex; gap: 12px; align-items: center; margin: 8px 0; flex-wrap: wrap; }
    .reactions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin: 10px 0; }
    .reactions button { padding: 8px 14px; cursor: pointer; border-radius: 999px; }
    .reactions button.active { background: #0e7c86; color: white; font-weight: bold; }
    .chip { display: inline-block; padding: 4px 10px; margin: 2px; border: 1px solid #0e7c86; border-radius: 999px; text-decoration: none; }
    .share-row { display: flex; gap: 8px; margin: 6px 0; flex-wrap: wrap; }
    .share-row select, .share-row button { padding: 8px; }
    .notice { background: #e2f4e5; color: #14551f; padding: 8px; border-radius: 8px; }
    .actions { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin: 16px 0; }
    .actions button { padding: 8px 16px; cursor: pointer; }
    .comment { padding: 8px 0; border-bottom: 1px solid rgba(0,0,0,.1); display: flex; gap: 8px; }
    .comment-form { display: flex; gap: 8px; margin-top: 12px; }
    .comment-form input { flex: 1; padding: 8px; }
    .hint { opacity: .75; font-size: .9em; }
    .small { font-size: .85em; }
    .danger { color: #b91c1c; font-weight: bold; }
</style>
