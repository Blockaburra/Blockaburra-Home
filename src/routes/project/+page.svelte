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
            comments = await ProjectApi.getComments(id).catch(() => []);
        } catch {
            error = "Project not found. It may be private, removed, or the link is wrong.";
        }
    }
    onMount(load);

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
    <title>Blockaburra - {project ? project.title : "Project"}</title>
    <meta name="description" content={project ? `View ${project.title} on Blockaburra.` : "View a project on Blockaburra."} />
    <meta property="og:title" content={project ? project.title : "Blockaburra project"} />
    <meta property="og:image" content="https://blockaburra.pages.dev/blockaburra-logo.svg" />
</svelte:head>

<NavigationBar />
<div class="main">
    <NavigationMargin />
    <main>
        {#if error}
            <h1>Project not found</h1>
            <p>{error}</p>
            <p><a href="/search">Search projects</a></p>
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
            <img class="thumb" alt="Project thumbnail"
                src={`${PUBLIC_API_URL}/api/v1/projects/getproject?projectID=${project.id}&requestType=thumbnail`} />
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

            <h2>Comments</h2>
            {#each comments as c}
                <div class="comment">
                    <b><a href={`/profile?user=${c.author}`}>{c.author}</a></b>
                    <span>{c.body}</span>
                    {#if username && c.author === username}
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
    .actions { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin: 16px 0; }
    .actions button { padding: 8px 16px; cursor: pointer; }
    .comment { padding: 8px 0; border-bottom: 1px solid rgba(0,0,0,.1); display: flex; gap: 8px; }
    .comment-form { display: flex; gap: 8px; margin-top: 12px; }
    .comment-form input { flex: 1; padding: 8px; }
    .hint { opacity: .75; font-size: .9em; }
    .small { font-size: .85em; }
    .danger { color: #b91c1c; font-weight: bold; }
</style>
