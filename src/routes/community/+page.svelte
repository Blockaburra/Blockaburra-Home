<script>
    import { onMount, onDestroy, tick } from "svelte";
    import { PUBLIC_API_URL } from "$env/static/public";
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";

    let community = null;
    let channels = [];
    let members = [];
    let messages = [];
    let activeChannel = null;
    let draft = "";
    let loading = true;
    let error = "";
    let notice = "";
    let loggedIn = false;
    let myUsername = "";
    let inviteParam = "";
    let poller = null;
    let chatBox;
    let newChannel = "";
    let showMembersMobile = false;
    let sharedProjects = [];
    let linkedStudios = [];
    let myStudios = [];
    let linkStudioId = "";
    let myProjects = [];
    let shareProjectId = "";
    // Site staff (admins/mods with manage_communities) can view and chat in
    // any community without joining first — the API already allows this.
    $: canChat = community && (community.isMember || community.isStaff);

    $: isOwner = community && community.myRole === "owner";
    $: canMod = community && (community.myRole === "owner" || community.myRole === "mod" || community.isStaff);
    $: inviteLink = community && community.inviteCode ? `${location.origin}/community?invite=${community.inviteCode}` : "";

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
            const qs = inviteParam ? `invite=${encodeURIComponent(inviteParam)}` : `id=${encodeURIComponent(new URLSearchParams(location.search).get("id") || "")}`;
            const data = await api(`/api/v1/communities/get?${qs}`);
            community = data.community; channels = data.channels || []; members = data.members || [];
            sharedProjects = data.projects || [];
            linkedStudios = data.linkedStudios || (community && community.linkedStudios) || [];
            if (!activeChannel && channels.length) activeChannel = channels[0].id;
            if ((community.isMember || community.isStaff) && activeChannel) await loadMessages(true);
            if (community.isMember || community.isStaff) { loadMyProjects(); loadMyStudios(); }
        } catch (e) { error = String(e.message || e); }
        loading = false;
    }
    async function loadMessages(reset = false) {
        if (!community || !activeChannel) return;
        try {
            const after = reset ? 0 : (messages.length ? messages[messages.length - 1].id : 0);
            const data = await api(`/api/v1/communities/messages?communityId=${community.id}&channelId=${activeChannel}&after=${after}`);
            const incoming = data.messages || [];
            if (reset) messages = incoming;
            else if (incoming.length) {
                const seen = new Set(messages.map((m) => m.id));
                messages = [...messages, ...incoming.filter((m) => !seen.has(m.id))];
            }
            if (incoming.length || reset) scrollDown();
        } catch (e) { /* polling errors stay quiet */ }
    }
    async function scrollDown() { await tick(); if (chatBox) chatBox.scrollTop = chatBox.scrollHeight; }
    async function switchChannel(id) { activeChannel = id; messages = []; await loadMessages(true); }
    async function join() {
        error = "";
        try {
            if (inviteParam) await api(`/api/v1/communities/joininvite`, { method: "POST", body: JSON.stringify({ invite: inviteParam }) });
            else await api(`/api/v1/communities/join`, { method: "POST", body: JSON.stringify({ id: community.id }) });
            notice = "You're in! Say g'day in #general.";
            await load();
        } catch (e) { error = String(e.message || e); }
    }
    async function send() {
        const text = draft.trim();
        if (!text) return;
        draft = ""; error = "";
        try {
            const data = await api(`/api/v1/communities/messages/send`, { method: "POST", body: JSON.stringify({ communityId: community.id, channelId: activeChannel, body: text }) });
            if (data.message && !messages.some((m) => m.id === data.message.id)) messages = [...messages, data.message];
            scrollDown();
        } catch (e) { error = String(e.message || e); draft = text; }
    }
    async function deleteMessage(m) {
        if (!confirm("Delete this message?")) return;
        try {
            await api(`/api/v1/communities/messages/delete`, { method: "POST", body: JSON.stringify({ id: m.id }) });
            messages = messages.map((x) => x.id === m.id ? { ...x, deleted: true, body: "" } : x);
        } catch (e) { error = String(e.message || e); }
    }
    async function report(payload, label) {
        const reason = prompt(`Report ${label} to the Blockaburra mods. What happened?`);
        if (!reason) return;
        try {
            await api(`/api/v1/communities/report`, { method: "POST", body: JSON.stringify({ ...payload, communityId: community.id, reason }) });
            notice = "Thanks — report sent to the mods.";
        } catch (e) { error = String(e.message || e); }
    }
    async function memberAction(action, username, role) {
        const verb = { kick: "Kick", ban: "Ban", unban: "Unban" }[action];
        if (verb && !confirm(`${verb} ${username}?`)) return;
        try {
            await api(`/api/v1/communities/members/${action}`, { method: "POST", body: JSON.stringify({ communityId: community.id, username, role }) });
            notice = "Done.";
            await load();
        } catch (e) { error = String(e.message || e); }
    }
    async function addChannel() {
        if (!newChannel.trim()) return;
        try {
            const data = await api(`/api/v1/communities/channels/create`, { method: "POST", body: JSON.stringify({ communityId: community.id, name: newChannel }) });
            newChannel = ""; await load(); if (data.channel) switchChannel(data.channel.id);
        } catch (e) { error = String(e.message || e); }
    }
    async function deleteChannel(ch) {
        if (!confirm(`Delete #${ch.name} and its messages?`)) return;
        try {
            await api(`/api/v1/communities/channels/delete`, { method: "POST", body: JSON.stringify({ communityId: community.id, channelId: ch.id }) });
            activeChannel = null; await load();
        } catch (e) { error = String(e.message || e); }
    }
    async function copyInvite() {
        try { await navigator.clipboard.writeText(inviteLink); notice = "Invite link copied — share it with mates!"; }
        catch { prompt("Copy your invite link:", inviteLink); }
    }
    async function regenInvite() {
        if (!confirm("Make a new invite link? The old one will stop working.")) return;
        try {
            const data = await api(`/api/v1/communities/invite/regenerate`, { method: "POST", body: JSON.stringify({ id: community.id }) });
            community = { ...community, inviteCode: data.inviteCode }; notice = "New invite link ready.";
        } catch (e) { error = String(e.message || e); }
    }
    async function leave() {
        if (!confirm(`Leave ${community.name}?`)) return;
        try { await api(`/api/v1/communities/leave`, { method: "POST", body: JSON.stringify({ id: community.id }) }); location.href = "/communities"; }
        catch (e) { error = String(e.message || e); }
    }
    async function deleteCommunity() {
        if (!confirm(`Delete ${community.name} forever? All channels and messages go too.`)) return;
        try { await api(`/api/v1/communities/delete`, { method: "POST", body: JSON.stringify({ id: community.id }) }); location.href = "/communities"; }
        catch (e) { error = String(e.message || e); }
    }
    async function loadMyStudios() {
        try {
            const data = await api(`/api/v1/studios/mine`);
            myStudios = (data.studios || []).filter((s) => s.myRole === "manager");
        } catch { myStudios = []; }
    }
    async function linkStudio() {
        try {
            await api(`/api/v1/communities/linkstudio`, { method: "POST", body: JSON.stringify({ communityId: community.id, studioId: linkStudioId ? Number(linkStudioId) : null }) });
            notice = linkStudioId ? "Studio linked! It now shows on both pages." : "Studio unlinked.";
            await load();
        } catch (e) { error = String(e.message || e); }
    }
    async function loadMyProjects() {
        try {
            const data = await api(`/api/v1/projects/getmyprojects`);
            myProjects = (Array.isArray(data) ? data : []).filter((pr) => !pr.private);
        } catch { myProjects = []; }
    }
    async function shareProject() {
        if (!shareProjectId) return;
        try {
            const data = await api(`/api/v1/communities/projects/add`, {
                method: "POST",
                body: JSON.stringify({ communityId: community.id, projectID: Number(shareProjectId) }),
            });
            sharedProjects = data.projects || sharedProjects;
            shareProjectId = "";
            notice = "Project shared with the community!";
        } catch (e) { error = String(e.message || e); }
    }
    async function removeSharedProject(pr) {
        if (!confirm(`Remove "${pr.title}" from ${community.name}?`)) return;
        try {
            const data = await api(`/api/v1/communities/projects/remove`, {
                method: "POST",
                body: JSON.stringify({ communityId: community.id, projectID: pr.id }),
            });
            sharedProjects = data.projects || sharedProjects.filter((x) => x.id !== pr.id);
        } catch (e) { error = String(e.message || e); }
    }
    function timeLabel(iso) {
        const d = new Date(String(iso).replace(" ", "T") + (String(iso).includes("Z") ? "" : "Z"));
        return isNaN(d) ? "" : d.toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    }
    onMount(async () => {
        loggedIn = Boolean(token());
        myUsername = localStorage.getItem("username") || "";
        inviteParam = new URLSearchParams(location.search).get("invite") || "";
        await load();
        poller = setInterval(() => { if (community && (community.isMember || community.isStaff)) loadMessages(false); }, 4000);
    });
    onDestroy(() => { if (poller) clearInterval(poller); });
</script>

<svelte:head><title>{community ? community.name + " - " : ""}Community - Blockaburra</title></svelte:head>

<NavigationBar />
<div class="main">
    <NavigationMargin />
    <div class="wrap">
        <a href="/communities">← All communities</a>
        {#if error}<p class="error">{error}</p>{/if}
        {#if notice}<p class="notice">{notice}</p>{/if}
        {#if loading}
            <p>Loading…</p>
        {:else if community}
            <header class="head">
                <span class="icon">{#if community.icon && community.icon.startsWith("http")}<img src={community.icon} alt="" />{:else}{community.icon || community.name.slice(0,1).toUpperCase()}{/if}</span>
                <div>
                    <h1>{community.name}</h1>
                    <p>{community.description}</p>
                    <small>{community.memberCount} member{community.memberCount === 1 ? "" : "s"} · owner {community.owner.username} · {community.isPublic ? "public" : "invite-only"}</small>
                </div>
            </header>

            {#if !canChat}
                <div class="card joinbox">
                    {#if community.banned}
                        <p>You've been banned from this community.</p>
                    {:else if !loggedIn}
                        <p>Sign in to join and chat.</p>
                        <a class="btn primary" href={`/signin?redirect=${encodeURIComponent(location.pathname + location.search)}`}>Sign in</a>
                    {:else}
                        <p>{inviteParam ? "You've been invited!" : "Join to see channels, members and chat."}</p>
                        <button class="primary" on:click={join}>Join {community.name}</button>
                    {/if}
                    {#if loggedIn}<button on:click={() => report({}, "this community")}>Report community</button>{/if}
                </div>
            {:else}
                <div class="layout">
                    <aside class="channels">
                        <h3>Channels</h3>
                        {#each channels as ch}
                            <div class="chanrow">
                                <button class:active={ch.id === activeChannel} on:click={() => switchChannel(ch.id)}>#{ch.name}</button>
                                {#if isOwner || community.isStaff}<button class="mini danger" title="Delete channel" on:click={() => deleteChannel(ch)}>✕</button>{/if}
                            </div>
                        {/each}
                        {#if canMod}
                            <div class="addchan">
                                <input placeholder="new-channel" maxlength="32" bind:value={newChannel} on:keydown={(e) => e.key === "Enter" && addChannel()} />
                                <button on:click={addChannel}>Add</button>
                            </div>
                        {/if}
                        <h3>Invite mates</h3>
                        <button class="primary" on:click={copyInvite}>Copy invite link</button>
                        {#if canMod}<button on:click={regenInvite}>New invite link</button>{/if}
                        <div class="dangerzone">
                            {#if !isOwner}<button on:click={leave}>Leave community</button>{/if}
                            {#if isOwner || community.isStaff}<button class="danger" on:click={deleteCommunity}>Delete community</button>{/if}
                            <button on:click={() => report({}, "this community")}>Report community</button>
                        </div>
                    </aside>

                    <section class="chat">
                        <div class="messages" bind:this={chatBox}>
                            {#if messages.length === 0}<p class="hint">No messages yet — say g'day!</p>{/if}
                            {#each messages as m (m.id)}
                                <div class="msg">
                                    <img class="pfp" src={`${PUBLIC_API_URL}/api/v1/users/getpfp?username=${encodeURIComponent(m.author)}`} alt="" />
                                    <div class="msgbody">
                                        <div><a href={`/profile?user=${encodeURIComponent(m.author)}`}><strong>{m.author}</strong></a>
                                            {#if m.role === "owner"}<span class="tag">owner</span>{:else if m.role === "mod"}<span class="tag">mod</span>{/if}
                                            <small>{timeLabel(m.createdAt)}</small></div>
                                        {#if m.deleted}<p class="deleted">Message deleted</p>{:else}<p>{m.body}</p>{/if}
                                    </div>
                                    <span class="msgactions">
                                        {#if !m.deleted && (m.author === myUsername || canMod)}<button class="mini" on:click={() => deleteMessage(m)}>Delete</button>{/if}
                                        {#if !m.deleted && m.author !== myUsername}<button class="mini" on:click={() => report({ messageId: m.id }, "this message")}>Report</button>{/if}
                                    </span>
                                </div>
                            {/each}
                        </div>
                        <form class="composer" on:submit|preventDefault={send}>
                            <input maxlength="500" placeholder="Message… be kind, no personal info" bind:value={draft} />
                            <button class="primary" disabled={!draft.trim()}>Send</button>
                        </form>
                    </section>

                    <aside class="members" class:open={showMembersMobile}>
                        <h3>Members ({members.length})</h3>
                        {#each members as mem}
                            <div class="member">
                                <img class="pfp" src={`${PUBLIC_API_URL}/api/v1/users/getpfp?username=${encodeURIComponent(mem.username)}`} alt="" />
                                <a href={`/profile?user=${encodeURIComponent(mem.username)}`}>{mem.username}</a>
                                {#if mem.role !== "member"}<span class="tag">{mem.role}</span>{/if}
                                {#if canMod && mem.username !== myUsername && mem.role !== "owner"}
                                    <span class="memberactions">
                                        {#if isOwner || community.isStaff}
                                            {#if mem.role === "mod"}<button class="mini" on:click={() => memberAction("role", mem.username, "member")}>Un-mod</button>
                                            {:else}<button class="mini" on:click={() => memberAction("role", mem.username, "mod")}>Make mod</button>{/if}
                                        {/if}
                                        <button class="mini" on:click={() => memberAction("kick", mem.username)}>Kick</button>
                                        <button class="mini danger" on:click={() => memberAction("ban", mem.username)}>Ban</button>
                                    </span>
                                {:else if mem.username !== myUsername}
                                    <button class="mini" on:click={() => report({ username: mem.username }, mem.username)}>Report</button>
                                {/if}
                            </div>
                        {/each}
                    </aside>
                </div>
                <section class="shared">
                    <h3>🎨 Linked studio{linkedStudios.length === 1 ? "" : "s"}</h3>
                    {#if linkedStudios.length}
                        {#each linkedStudios as st}
                            <p><a href={`/studios?id=${st.id}`}><b>{st.title}</b></a>
                               · {st.projects} project(s) · {st.followers} follower(s)
                               {#if st.description}<br /><small>{st.description}</small>{/if}</p>
                        {/each}
                        <p class="hint">The studio is the project gallery for this community — separate page, curators and followers, just cross-linked.</p>
                    {:else}
                        <p class="hint">No studio linked yet. <a href="/studios">Browse studios</a> — a studio is a gallery of projects with curators and managers.</p>
                    {/if}
                    {#if canMod && myStudios.length}
                        <div class="shareform">
                            <select bind:value={linkStudioId} aria-label="Studio to link">
                                <option value="">No linked studio</option>
                                {#each myStudios as st}<option value={st.id}>{st.title}</option>{/each}
                            </select>
                            <button class="primary" on:click={linkStudio}>Link studio</button>
                        </div>
                    {/if}
                    <h3>Shared projects</h3>
                    {#if sharedProjects.length}
                        <div class="projgrid">
                            {#each sharedProjects as pr}
                                <div class="projcard">
                                    <a href={`/project?id=${pr.id}`}>
                                        <img alt="" src={`${PUBLIC_API_URL}/api/v1/projects/getproject?projectID=${pr.id}&requestType=thumbnail`} />
                                        <strong>{pr.title}</strong>
                                    </a>
                                    <small>by <a href={`/profile?user=${encodeURIComponent(pr.author.username)}`}>{pr.author.username}</a>{#if pr.addedBy} · shared by {pr.addedBy}{/if}</small>
                                    {#if pr.author.username === myUsername || pr.addedBy === myUsername || canMod}
                                        <button class="mini danger" on:click={() => removeSharedProject(pr)}>Remove</button>
                                    {/if}
                                </div>
                            {/each}
                        </div>
                    {:else}
                        <p class="hint">No projects shared here yet — share one of yours below!</p>
                    {/if}
                    {#if myProjects.length}
                        <div class="shareform">
                            <select bind:value={shareProjectId} aria-label="Your project">
                                <option value="">Choose one of your public projects…</option>
                                {#each myProjects as pr}<option value={pr.id}>{pr.title}</option>{/each}
                            </select>
                            <button class="primary" disabled={!shareProjectId} on:click={shareProject}>Share project</button>
                        </div>
                    {:else if loggedIn}
                        <p class="hint">Share a project from the editor first, then you can add it here.</p>
                    {/if}
                </section>
                <button class="membersToggle" on:click={() => (showMembersMobile = !showMembersMobile)}>{showMembersMobile ? "Hide" : "Show"} members</button>
            {/if}
        {/if}
    </div>
</div>

<style>
    .wrap { max-width: 1100px; margin: 0 auto; padding: 16px; font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; }
    h1 { color: #0a5c66; margin: 0; }
    :global(body.dark-mode) h1 { color: #7fd4dc; }
    .head { display: flex; gap: 14px; align-items: center; margin: 12px 0; }
    .head p { margin: 4px 0; }
    .icon { flex: 0 0 56px; width: 56px; height: 56px; border-radius: 16px; background: linear-gradient(135deg,#0e7c86,#3d9970); color: white; display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: bold; overflow: hidden; }
    .icon img { width: 100%; height: 100%; object-fit: cover; }
    .layout { display: grid; grid-template-columns: 200px 1fr 230px; gap: 14px; align-items: start; }
    .channels, .members { border: 1px solid #cfdde0; border-radius: 12px; padding: 12px; background: rgba(14,124,134,.04); }
    .channels h3, .members h3 { margin: 8px 0; color: #0a5c66; }
    :global(body.dark-mode) .channels h3, :global(body.dark-mode) .members h3 { color: #7fd4dc; }
    .chanrow { display: flex; gap: 4px; margin: 3px 0; }
    .chanrow button:first-child { flex: 1; text-align: left; }
    .chanrow button.active { background: #0e7c86; color: white; }
    .addchan { display: flex; gap: 4px; margin-top: 8px; }
    .addchan input { min-width: 0; }
    .dangerzone { display: flex; flex-direction: column; gap: 6px; margin-top: 14px; }
    .channels > button { width: 100%; margin: 3px 0; }
    input { padding: 9px 11px; border-radius: 8px; border: 1px solid #b9cdd1; font: inherit; box-sizing: border-box; width: 100%; }
    button, .btn { padding: 8px 12px; border-radius: 8px; border: 1px solid #0e7c86; background: transparent; color: #0a5c66; font-weight: bold; cursor: pointer; text-decoration: none; display: inline-block; }
    :global(body.dark-mode) button, :global(body.dark-mode) .btn { color: #7fd4dc; }
    .primary { background: #0e7c86; color: white !important; }
    .danger { border-color: #c0392b; color: #c0392b !important; }
    .mini { padding: 2px 7px; font-size: 12px; }
    .chat { border: 1px solid #cfdde0; border-radius: 12px; display: flex; flex-direction: column; min-height: 420px; }
    .messages { flex: 1; overflow-y: auto; max-height: 62vh; padding: 12px; }
    .msg { display: flex; gap: 10px; padding: 7px 4px; border-radius: 8px; }
    .msg:hover { background: rgba(14,124,134,.06); }
    .msgbody { flex: 1; min-width: 0; }
    .msgbody p { margin: 2px 0; white-space: pre-wrap; word-break: break-word; }
    .deleted { opacity: .55; font-style: italic; }
    .pfp { width: 34px; height: 34px; border-radius: 50%; flex: 0 0 34px; }
    .tag { background: #e08a2e; color: white; border-radius: 999px; padding: 1px 7px; font-size: 11px; font-weight: bold; margin-left: 5px; }
    .msgactions { display: flex; gap: 4px; align-items: flex-start; }
    .composer { display: flex; gap: 8px; padding: 10px; border-top: 1px solid #cfdde0; }
    .member { display: flex; align-items: center; gap: 7px; padding: 5px 0; flex-wrap: wrap; }
    .member .pfp { width: 26px; height: 26px; flex-basis: 26px; }
    .memberactions { display: flex; gap: 3px; flex-wrap: wrap; }
    .card { border: 1px solid #cfdde0; border-radius: 12px; padding: 18px; background: rgba(14,124,134,.04); }
    .joinbox { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .error { background: #ffe3e3; color: #8a1111; padding: 10px; border-radius: 8px; }
    .notice { background: #e2f4e5; color: #14551f; padding: 10px; border-radius: 8px; }
    .hint, small { opacity: .75; }
    .membersToggle { display: none; margin-top: 10px; }
    .shared { margin-top: 18px; border: 1px solid #cfdde0; border-radius: 12px; padding: 14px; background: rgba(14,124,134,.04); }
    .projgrid { display: flex; flex-wrap: wrap; gap: 12px; }
    .projcard { width: 180px; display: flex; flex-direction: column; gap: 4px; }
    .projcard img { width: 180px; height: 135px; object-fit: cover; border-radius: 8px; border: 1px solid rgba(0,0,0,.15); }
    .shareform { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
    .shareform select { padding: 9px; border-radius: 8px; max-width: 100%; }
    @media (max-width: 820px) {
        .layout { grid-template-columns: 1fr; }
        .channels { order: 1; } .chat { order: 2; min-height: 340px; }
        .members { order: 3; display: none; } .members.open { display: block; }
        .membersToggle { display: inline-block; }
        .messages { max-height: 50vh; }
    }
</style>
