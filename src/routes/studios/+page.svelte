<script>
    import { onMount } from "svelte";
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";
    import Project from "$lib/Project/Project.svelte";
    import ProjectApi from "../../resources/projectapi.js";

    let studios = [];
    let studio = null;
    let error = "";
    let username = "";
    let newTitle = "";
    let newDescription = "";
    let addProjectId = "";
    let query = "";

    async function load() {
        username = localStorage.getItem("username") || "";
        const params = new URLSearchParams(location.search);
        const id = params.get("id");
        query = params.get("q") || "";
        try {
            if (id) studio = await ProjectApi.getStudio(id);
            else studios = await ProjectApi.listStudios(query);
        } catch (e) { error = "Could not load studios."; }
    }
    onMount(load);
    async function act(action, payload, reload = true) {
        try { await ProjectApi.studioAction(action, payload); if (reload) await load(); }
        catch (e) { alert("That did not work. Are you signed in? " + e); }
    }
    async function create() {
        if (!newTitle.trim()) return;
        try {
            const r = await ProjectApi.studioAction("create", { title: newTitle.trim(), description: newDescription.trim() });
            location.href = `/studios?id=${r.id}`;
        } catch (e) { alert("Could not create studio: " + e); }
    }
</script>

<svelte:head>
    <title>Blockaburra - Studios</title>
    <meta name="description" content="Studios on Blockaburra: collections of projects by the community." />
    <meta property="og:title" content="Blockaburra - Studios" />
    <meta property="og:image" content="https://blockaburra.pages.dev/blockaburra-logo.svg" />
</svelte:head>

<NavigationBar />
<div class="main">
    <NavigationMargin />
    <main>
        {#if error}<p>{error}</p>{/if}
        {#if studio}
            <p><a href="/studios">← All studios</a></p>
            <h1>{studio.title}</h1>
            <p>{studio.description}</p>
            <p>Owner: <a href={`/profile?user=${studio.owner.username}`}>{studio.owner.username}</a>
               · {studio.members.length} member(s)</p>
            {#if username && !studio.isMember}
                <button on:click={() => act("join", { id: studio.id })}>Join studio</button>
            {:else if username && studio.isMember && !studio.isOwner}
                <button on:click={() => act("leave", { id: studio.id })}>Leave studio</button>
            {/if}
            {#if studio.isOwner}
                <button on:click={() => { if (confirm("Delete this studio?")) act("delete", { id: studio.id }).then(() => location.href = "/studios"); }}>Delete studio</button>
            {/if}
            <h2>Projects</h2>
            <div class="grid">
                {#each studio.projects as project}
                    <div>
                        <Project {...project} />
                        {#if studio.isOwner || project.author.username === username}
                            <button on:click={() => { if (confirm(`Remove "${project.title}" from this studio?`)) act("removeproject", { studioID: studio.id, projectID: project.id }); }}>Remove from studio</button>
                        {/if}
                    </div>
                {:else}<p>No public projects in this studio yet.</p>{/each}
            </div>
            {#if username}
                <h2>Add your project</h2>
                <p>Join the studio first, then add one of your own public projects by ID.</p>
                <input bind:value={addProjectId} placeholder="Project ID" inputmode="numeric" />
                <button on:click={() => act("addproject", { studioID: studio.id, projectID: Number(addProjectId) })}>Add project</button>
            {/if}
            <h2>Members</h2>
            {#each studio.members as m}<p><a href={`/profile?user=${m.username}`}>{m.username}</a></p>{/each}
        {:else}
            <h1>Studios</h1>
            <p>Studios are collections of projects. Search: <a href="/search?q=studio:">studio search</a></p>
            {#each studios as s}
                <div class="studio">
                    <a href={`/studios?id=${s.id}`}><b>{s.title}</b></a>
                    <span>by {s.owner.username} · {s.members} member(s) · {s.projects} project(s)</span>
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
    .main { position: absolute; left: 0; top: 0; width: 100%; min-width: 1000px; }
    main { margin: 0 20%; width: 60%; padding: 16px 0 48px; }
    .studio { padding: 12px 0; border-bottom: 1px solid rgba(0,0,0,.1); }
    .grid { display: flex; flex-wrap: wrap; }
    input { padding: 8px; margin: 4px 0; width: 320px; max-width: 90%; }
    button { padding: 8px 16px; cursor: pointer; margin: 4px 4px 4px 0; }
</style>
