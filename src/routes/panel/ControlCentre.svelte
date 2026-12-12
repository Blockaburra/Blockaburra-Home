<script>
    // Blockaburra Control Centre (batch 2): the expanded panel.
    // Every section/action here is shown only when the signed-in user holds
    // the matching permission, and the API checks the same permission
    // server-side on every request — hiding a button is never the security.
    import { onMount } from "svelte";
    import { PUBLIC_API_URL } from "$env/static/public";
    import { BADGE_CATALOGUE, badgeInfo } from "../../resources/badges.js";
    import { RANKS, rankOfUser } from "../../resources/ranks.js";

    export let permissions = [];
    export let catalogue = [];
    export let myUsername = "";
    export let isAdmin = false;

    // Reactive so sections appear once permissions load from the API.
    $: can = (perm) => permissions.includes(perm);
    $: sections = [
        { id: "users", label: "👥 Users & permissions", show: can("view_users") },
        { id: "projects", label: "🎮 Projects", show: can("feature_projects") || can("delete_projects") },
        { id: "comments", label: "💬 Comments", show: can("delete_comments") },
        { id: "communities", label: "🏘️ Communities", show: can("manage_communities") },
        { id: "reports", label: "🚩 Reports", show: can("view_reports") },
        { id: "settings", label: "⚙️ Site settings", show: can("site_settings") },
        { id: "audit", label: "🧾 Audit log", show: can("view_audit_log") },
        { id: "errors", label: "🐛 Error log", show: can("view_error_log") },
    ].filter((s) => s.show);
    let section = "";
    // The site owner account is locked with full access forever (API also
    // rejects every mutation targeting it with 403 OwnerProtected).
    $: selectedIsOwner = Boolean(selectedUser && (selectedUser.isOwner || selectedUser.ownerLocked || selectedUser.fullAccess));
    $: userIsOwner = (u) => Boolean(u && (u.isOwner || u.ownerLocked || u.fullAccess));
    // The one owner-lock exception: the owner may edit their OWN badges.
    // Other admins/mods still cannot touch the owner's badges (the API
    // rejects that with OwnerProtected), and every other owner protection
    // (rank, permissions, ban, delete, password reset, rename) stays.
    $: selectedIsSelf = Boolean(selectedUser && myUsername &&
        String(selectedUser.username).toLowerCase() === String(myUsername).toLowerCase());
    $: canEditSelectedBadges = can("manage_badges") && (!selectedIsOwner || selectedIsSelf);
    $: if (!section && sections.length) section = sections[0].id;

    let feedback = "";
    let errorMsg = "";
    let busy = false;
    async function api(path, options = {}) {
        const res = await fetch(`${PUBLIC_API_URL}${path}`, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("token")}`,
                ...(options.headers || {}),
            },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || data.error || `Request failed (${res.status})`);
        return data;
    }
    async function run(fn, okMessage) {
        busy = true; feedback = ""; errorMsg = "";
        try {
            const result = await fn();
            if (okMessage) feedback = typeof okMessage === "function" ? okMessage(result) : okMessage;
            return result;
        } catch (e) {
            errorMsg = e.message;
            return null;
        } finally { busy = false; }
    }
    const fmtDate = (v) => {
        if (!v) return "";
        const d = new Date(String(v).replace(" ", "T") + (String(v).endsWith("Z") ? "" : "Z"));
        return isNaN(d) ? String(v) : d.toLocaleString();
    };

    /* ---------- Users ---------- */
    let userSearch = "";
    let userRoleFilter = "";
    let users = null;
    let usersPage = 1;
    let usersPages = 1;
    let usersTotal = 0;
    let selectedUser = null;
    let editForm = { username: "", bio: "", email: "" };
    let banReason = "";
    let banDays = "";
    let tempPassword = "";
    let permState = null;
    let permDraft = {}; // perm -> "default" | "grant" | "revoke"
    let badgeDraft = [];
    let rankDraft = "member";

    async function loadUsers(page = usersPage) {
        usersPage = page;
        const params = new URLSearchParams({ page: String(page), pageSize: "25" });
        if (userSearch.trim()) params.set("search", userSearch.trim());
        if (userRoleFilter) params.set("role", userRoleFilter);
        const data = await run(() => api(`/api/v1/admin/users?${params}`));
        if (data) { users = data.users; usersPages = data.pages; usersTotal = data.total; }
    }
    async function selectUser(username) {
        tempPassword = ""; permState = null;
        const data = await run(() => api(`/api/v1/admin/users/get?target=${encodeURIComponent(username)}`));
        if (!data) return;
        selectedUser = data.user;
        editForm = { username: selectedUser.username, bio: selectedUser.bio || "", email: selectedUser.email || "" };
        badgeDraft = (selectedUser.badges || []).filter((b) => badgeInfo(b));
        rankDraft = rankOfUser(selectedUser).id;
        if (can("manage_permissions")) loadPermissions(username);
    }
    async function refreshSelected() {
        if (selectedUser) await selectUser(selectedUser.username);
        await loadUsers();
    }
    async function saveUserEdits() {
        const payload = { target: selectedUser.username };
        if (editForm.username !== selectedUser.username) payload.username = editForm.username.trim();
        if (editForm.bio !== (selectedUser.bio || "")) payload.bio = editForm.bio;
        if (editForm.email && editForm.email !== selectedUser.email) payload.email = editForm.email.trim();
        if (Object.keys(payload).length === 1) { errorMsg = "Nothing changed yet."; return; }
        if (!confirm(`Save these changes to ${selectedUser.username}?`)) return;
        const data = await run(
            () => api("/api/v1/admin/users/update", { method: "POST", body: JSON.stringify(payload) }),
            `Saved changes to ${selectedUser.username}.`,
        );
        if (data) { selectedUser = data.user; editForm.username = data.user.username; await loadUsers(); }
    }
    async function resetAvatar() {
        if (!confirm(`Reset ${selectedUser.username}'s profile picture to the default kookaburra?`)) return;
        const data = await run(
            () => api("/api/v1/admin/users/update", { method: "POST", body: JSON.stringify({ target: selectedUser.username, avatarReset: true }) }),
            "Profile picture reset.",
        );
        if (data) await refreshSelected();
    }
    async function setRank() {
        const rank = RANKS.find((r) => r.id === rankDraft);
        if (!rank) return;
        if (!confirm(`Change ${selectedUser.username}'s rank to ${rank.name}?\n\n${rank.meaning}\n\nThis changes what they can do straight away.`)) return;
        const data = await run(
            () => api("/api/v1/admin/users/rank", {
                method: "POST",
                body: JSON.stringify({ target: selectedUser.username, rank: rank.id }),
            }),
            `${selectedUser.username} is now a ${rank.name}.`,
        );
        if (data) await refreshSelected();
    }
    async function banUser() {
        const days = Number(banDays);
        const when = days > 0 ? `for ${days} day${days === 1 ? "" : "s"}` : "permanently";
        if (!confirm(`Ban ${selectedUser.username} ${when}? They will be signed out straight away.`)) return;
        const data = await run(
            () => api("/api/v1/users/ban", {
                method: "POST",
                body: JSON.stringify({ target: selectedUser.username, toggle: true, reason: banReason, time: days > 0 ? days * 24 * 60 * 60 * 1000 : 0 }),
            }),
            `${selectedUser.username} banned ${when}.`,
        );
        if (data) await refreshSelected();
    }
    async function unbanUser() {
        if (!confirm(`Unban ${selectedUser.username}?`)) return;
        const data = await run(
            () => api("/api/v1/users/ban", { method: "POST", body: JSON.stringify({ target: selectedUser.username, toggle: false, reason: "" }) }),
            `${selectedUser.username} unbanned.`,
        );
        if (data) await refreshSelected();
    }
    async function resetPassword() {
        if (!confirm(`Reset ${selectedUser.username}'s password? They will be signed out everywhere and must change the temporary password when they next sign in.`)) return;
        const data = await run(
            () => api("/api/v1/admin/users/reset-password", { method: "POST", body: JSON.stringify({ target: selectedUser.username }) }),
            "Temporary password created — copy it now, it is only shown once.",
        );
        if (data) tempPassword = data.temporaryPassword;
    }
    async function deleteUser() {
        const typed = prompt(`This permanently deletes ${selectedUser.username}, their projects, comments and communities. Type their username to confirm:`);
        if (typed !== selectedUser.username) { if (typed !== null) errorMsg = "Username did not match — nothing deleted."; return; }
        const name = selectedUser.username;
        const data = await run(
            () => api("/api/v1/users/deleteaccount", { method: "POST", body: JSON.stringify({ target: name }) }),
            `${name} deleted.`,
        );
        if (data) { selectedUser = null; await loadUsers(); }
    }
    async function loadPermissions(username) {
        const data = await run(() => api(`/api/v1/admin/users/permissions?target=${encodeURIComponent(username)}`));
        if (!data) return;
        permState = data;
        permDraft = {};
        for (const entry of catalogue) {
            permDraft[entry.id] = entry.id in data.overrides ? (data.overrides[entry.id] ? "grant" : "revoke") : "default";
        }
    }
    function draftEffective(perm) {
        if (!permState) return false;
        const draft = permDraft[perm];
        if (draft === "grant") return true;
        if (draft === "revoke") return false;
        return permState.roleDefaults.includes(perm);
    }
    async function savePermissions() {
        const payload = {};
        for (const entry of catalogue) {
            const draft = permDraft[entry.id];
            payload[entry.id] = draft === "grant" ? true : draft === "revoke" ? false : null;
        }
        if (!confirm(`Save permission changes for ${selectedUser.username}?`)) return;
        const data = await run(
            () => api("/api/v1/admin/users/permissions", { method: "POST", body: JSON.stringify({ target: selectedUser.username, permissions: payload }) }),
            `Permissions saved for ${selectedUser.username}.`,
        );
        if (data) { permState = data; await loadPermissions(selectedUser.username); }
    }
    function toggleBadge(id, checked) {
        badgeDraft = checked ? [...new Set([...badgeDraft, id])] : badgeDraft.filter((b) => b !== id);
    }
    async function saveBadges() {
        const data = await run(
            () => api("/api/v1/users/setBadges", { method: "POST", body: JSON.stringify({ target: selectedUser.username, badges: badgeDraft }) }),
            `Badges saved for ${selectedUser.username}.`,
        );
        if (data) await refreshSelected();
    }

    /* ---------- Projects ---------- */
    let projectSearch = "";
    let projects = null;
    let projectsPage = 1;
    let projectsPages = 1;
    async function loadProjects(page = projectsPage) {
        projectsPage = page;
        const params = new URLSearchParams({ page: String(page), pageSize: "25" });
        if (projectSearch.trim()) params.set("search", projectSearch.trim());
        const data = await run(() => api(`/api/v1/admin/projects?${params}`));
        if (data) { projects = data.projects; projectsPages = data.pages; }
    }
    async function projectAction(project, action, value, confirmText, okText) {
        if (confirmText && !confirm(confirmText)) return;
        const data = await run(
            () => api(`/api/v1/projects/${action}`, { method: "POST", body: JSON.stringify({ projectID: project.id, value }) }),
            okText,
        );
        if (data) await loadProjects();
    }
    async function deleteProject(project) {
        if (!confirm(`Permanently delete "${project.title}" by ${project.author}? The project file and its comments go too. This cannot be undone.`)) return;
        const data = await run(
            () => api("/api/v1/admin/projects/delete", { method: "POST", body: JSON.stringify({ id: project.id }) }),
            `Deleted "${project.title}".`,
        );
        if (data) await loadProjects();
    }

    /* ---------- Comments ---------- */
    let commentSearch = "";
    let comments = null;
    let commentsPage = 1;
    let commentsPages = 1;
    async function loadComments(page = commentsPage) {
        commentsPage = page;
        const params = new URLSearchParams({ page: String(page), pageSize: "25" });
        if (commentSearch.trim()) params.set("search", commentSearch.trim());
        const data = await run(() => api(`/api/v1/admin/comments?${params}`));
        if (data) { comments = data.comments; commentsPages = data.pages; }
    }
    async function deleteComment(comment) {
        if (!confirm(`Delete this comment by ${comment.author}?\n\n${comment.body}`)) return;
        const data = await run(
            () => api("/api/v1/admin/comments/delete", { method: "POST", body: JSON.stringify({ id: comment.id }) }),
            "Comment deleted.",
        );
        if (data) await loadComments();
    }

    /* ---------- Communities ---------- */
    let communitySearch = "";
    let communities = null;
    let communitiesPage = 1;
    let communitiesPages = 1;
    let communityMessages = null;
    let messagesFor = null;
    async function loadCommunities(page = communitiesPage) {
        communitiesPage = page;
        const params = new URLSearchParams({ page: String(page), pageSize: "25" });
        if (communitySearch.trim()) params.set("search", communitySearch.trim());
        const data = await run(() => api(`/api/v1/admin/communities?${params}`));
        if (data) { communities = data.communities; communitiesPages = data.pages; }
    }
    async function deleteCommunity(community) {
        const typed = prompt(`This permanently deletes the community "${community.name}" with all its channels and messages. Type the community name to confirm:`);
        if (typed !== community.name) { if (typed !== null) errorMsg = "Name did not match — nothing deleted."; return; }
        const data = await run(
            () => api("/api/v1/admin/communities/delete", { method: "POST", body: JSON.stringify({ id: community.id }) }),
            `Community "${community.name}" deleted.`,
        );
        if (data) { communityMessages = null; messagesFor = null; await loadCommunities(); }
    }
    async function loadCommunityMessages(community) {
        messagesFor = community;
        const data = await run(() => api(`/api/v1/admin/communities/messages?communityId=${community.id}&pageSize=50`));
        if (data) communityMessages = data.messages;
    }
    async function deleteCommunityMessage(message) {
        if (!confirm(`Delete this message by ${message.author}?\n\n${message.body}`)) return;
        const data = await run(
            () => api("/api/v1/admin/communities/messages/delete", { method: "POST", body: JSON.stringify({ id: message.id }) }),
            "Message deleted.",
        );
        if (data && messagesFor) await loadCommunityMessages(messagesFor);
    }

    /* ---------- Reports ---------- */
    let reports = null;
    let reportsPage = 1;
    let reportsPages = 1;
    let reportsFilter = "open";
    async function loadReports(page = reportsPage) {
        reportsPage = page;
        const params = new URLSearchParams({ page: String(page), pageSize: "25" });
        if (reportsFilter === "open") params.set("resolved", "0");
        if (reportsFilter === "resolved") params.set("resolved", "1");
        const data = await run(() => api(`/api/v1/admin/reports?${params}`));
        if (data) { reports = data.reports; reportsPages = data.pages; }
    }
    async function resolveReport(report) {
        const data = await run(
            () => api("/api/v1/reports/resolveReport", { method: "POST", body: JSON.stringify({ id: report.id }) }),
            "Report closed.",
        );
        if (data) await loadReports();
    }

    /* ---------- Settings / audit / errors ---------- */
    let settings = null;
    async function loadSettings() {
        const data = await run(() => api("/api/v1/admin/settings"));
        if (data) settings = data.settings;
    }
    async function setSetting(key, value, label) {
        if (!confirm(`${value ? "Turn ON" : "Turn OFF"} ${label} for the whole site?`)) return;
        const data = await run(
            () => api("/api/v1/admin/settings", { method: "POST", body: JSON.stringify({ [key]: value }) }),
            `${label} is now ${value ? "on" : "off"}.`,
        );
        if (data) settings = data.settings;
    }
    let auditEntries = null;
    let auditPage = 1;
    let auditPages = 1;
    let auditSearch = "";
    async function loadAudit(page = auditPage) {
        auditPage = page;
        const params = new URLSearchParams({ page: String(page), pageSize: "50" });
        if (auditSearch.trim()) params.set("search", auditSearch.trim());
        const data = await run(() => api(`/api/v1/admin/audit?${params}`));
        if (data) { auditEntries = data.entries; auditPages = data.pages; }
    }
    let errors = null;
    async function loadErrors() {
        const data = await run(() => api("/api/v1/admin/errors"));
        if (data) errors = data.errors || [];
    }

    function openSection(id) {
        section = id;
        feedback = ""; errorMsg = "";
        if (id === "users" && !users) loadUsers(1);
        if (id === "projects" && !projects) loadProjects(1);
        if (id === "comments" && !comments) loadComments(1);
        if (id === "communities" && !communities) loadCommunities(1);
        if (id === "reports" && !reports) loadReports(1);
        if (id === "settings" && !settings) loadSettings();
        if (id === "audit" && !auditEntries) loadAudit(1);
        if (id === "errors" && !errors) loadErrors();
    }
    let openedOnce = false;
    $: if (section && !openedOnce) { openedOnce = true; openSection(section); }
    onMount(() => { if (section && !openedOnce) { openedOnce = true; openSection(section); } });
</script>

<div class="cc">
    <h2>Control Centre</h2>
    <p class="cc-help">
        Signed in as <strong>{myUsername}</strong>{isAdmin ? " (admin)" : ""}. You can see
        {permissions.length} permission{permissions.length === 1 ? "" : "s"}; sections you do not
        have permission for are hidden, and the server checks every action anyway.
    </p>
    <div class="cc-tabs" role="tablist" aria-label="Control Centre sections">
        {#each sections as s}
            <button class="cc-tab" data-active={section === s.id} on:click={() => openSection(s.id)}>{s.label}</button>
        {/each}
    </div>
    {#if feedback}<p class="cc-feedback cc-ok" role="status">✅ {feedback}</p>{/if}
    {#if errorMsg}<p class="cc-feedback cc-error" role="alert">⚠️ {errorMsg}</p>{/if}
    {#if busy}<p class="cc-help">Working…</p>{/if}

    {#if section === "users"}
        <div class="cc-row">
            <input type="search" placeholder="Search username or email…" bind:value={userSearch}
                on:keydown={(e) => e.key === "Enter" && loadUsers(1)} aria-label="Search users" />
            <select bind:value={userRoleFilter} aria-label="Filter by role">
                <option value="">All roles</option>
                <option value="admin">Admins</option>
                <option value="mod">Mods</option>
                <option value="user">Users</option>
            </select>
            <button class="cc-btn" disabled={busy} on:click={() => loadUsers(1)}>Search</button>
            <span class="cc-help">{usersTotal} account{usersTotal === 1 ? "" : "s"}</span>
        </div>
        {#if users}
            <div class="cc-list">
                {#each users as u}
                    <button class="cc-item" data-active={selectedUser && selectedUser.username === u.username}
                        on:click={() => selectUser(u.username)}>
                        <img src={`${PUBLIC_API_URL}/api/v1/users/getpfp?username=${encodeURIComponent(u.username)}`} alt="" width="32" height="32" />
                        <span class="cc-item-main">
                            <strong>{u.username}</strong>
                            <span class="cc-rank"><span class="cc-badge" title={rankOfUser(u).meaning}>{rankOfUser(u).name}</span><small class="cc-rank-sublabel">{rankOfUser(u).sublabel}</small></span>
                            {#if userIsOwner(u)}<span class="cc-badge">👑 Owner — locked, full access</span>{/if}
                            {#if u.banned}<span class="cc-badge cc-badge-red">banned</span>{/if}
                            <small>joined {fmtDate(u.joined)} · {u.projectCount ?? 0} projects{#if u.email} · {u.email}{/if}</small>
                        </span>
                    </button>
                {:else}
                    <p class="cc-help">No users match that search.</p>
                {/each}
            </div>
            <div class="cc-row">
                <button class="cc-btn" disabled={busy || usersPage <= 1} on:click={() => loadUsers(usersPage - 1)}>← Prev</button>
                <span>Page {usersPage} of {usersPages}</span>
                <button class="cc-btn" disabled={busy || usersPage >= usersPages} on:click={() => loadUsers(usersPage + 1)}>Next →</button>
            </div>
        {/if}

        {#if selectedUser}
            <article class="cc-card">
                <h3>{selectedUser.username} <span class="cc-rank"><span class="cc-badge" title={rankOfUser(selectedUser).meaning}>{rankOfUser(selectedUser).name}</span><small class="cc-rank-sublabel">{rankOfUser(selectedUser).sublabel}</small></span>
                    {#if selectedIsOwner}<span class="cc-badge">👑 Owner — locked, full access</span>{/if}
                    {#if selectedUser.banned}<span class="cc-badge cc-badge-red">banned</span>{/if}</h3>
                {#if selectedIsOwner}
                    <p class="cc-help"><strong>Owner — locked, full access.</strong>
                    This account always has every permission. It cannot be demoted, banned,
                    suspended, deleted, renamed, have its rank or permissions changed, or
                    have its password reset — by anyone, including other admins. The controls
                    for those actions are hidden for the owner; the API rejects them too.
                    {#if selectedIsSelf}
                        The one exception: as the owner you can award/remove your own
                        badges in the Badges section below.
                    {:else}
                        Only the owner themselves can change the owner's badges.
                    {/if}</p>
                {/if}
                <p class="cc-help">
                    Joined {fmtDate(selectedUser.joined)}
                    {#if selectedUser.counts}· {selectedUser.counts.projects} projects · {selectedUser.counts.comments} comments · {selectedUser.counts.openReports} open reports{/if}
                    {#if selectedUser.banned}· ban reason: {selectedUser.banReason || "(none)"}
                        {#if selectedUser.unbanTime}· until {new Date(selectedUser.unbanTime).toLocaleString()}{:else}· permanent{/if}{/if}
                </p>
                <p>
                    <a href={`/profile?username=${encodeURIComponent(selectedUser.username)}`}>View profile</a>
                </p>

                {#if !selectedIsOwner && can("edit_users")}
                    <h4>Edit account</h4>
                    <label>Username <input type="text" maxlength="24" bind:value={editForm.username} /></label>
                    <label>Email <input type="email" maxlength="254" bind:value={editForm.email} placeholder="(hidden — needs edit permission)" /></label>
                    <label>Bio <textarea rows="3" maxlength="2000" bind:value={editForm.bio}></textarea></label>
                    <div class="cc-row">
                        <button class="cc-btn cc-primary" disabled={busy} on:click={saveUserEdits}>Save edits</button>
                        <button class="cc-btn" disabled={busy} on:click={resetAvatar}>Reset profile picture</button>
                    </div>
                {/if}

                {#if !selectedIsOwner && can("change_roles")}
                    <h4>Rank</h4>
                    <p class="cc-help">
                        Current rank: <strong>{rankOfUser(selectedUser).name}</strong>
                        <span class="cc-rank-sublabel">{rankOfUser(selectedUser).sublabel}</span>
                        — {rankOfUser(selectedUser).meaning}
                    </p>
                    <p class="cc-help">
                        Pick a new rank below. Ranks map onto the account's role:
                        New Chick and Kookaburra are members (new vs full),
                        Guard Kookaburra is a moderator, and King Kookaburra is an
                        administrator. Individual permission grants/revokes below
                        still apply on top. Only admins can grant or remove
                        King Kookaburra, you cannot change your own rank, and the
                        last King Kookaburra cannot be demoted. Every change is
                        audit-logged.
                    </p>
                    {#each RANKS as rank}
                        <label class="cc-rank-option">
                            <input type="radio" name="rank-picker" value={rank.id}
                                bind:group={rankDraft}
                                disabled={busy || (rank.id === "admin" && !isAdmin) || selectedUser.username === myUsername} />
                            <span>
                                <strong>{rank.name}</strong>
                                {#if rankOfUser(selectedUser).id === rank.id}<span class="cc-badge">current</span>{/if}
                                <small class="cc-rank-sublabel">{rank.sublabel}</small>
                                <small>{rank.meaning}</small>
                            </span>
                        </label>
                    {/each}
                    {#if selectedUser.username === myUsername}
                        <p class="cc-help">You cannot change your own rank.</p>
                    {/if}
                    <div class="cc-row">
                        <button class="cc-btn cc-primary"
                            disabled={busy || rankDraft === rankOfUser(selectedUser).id || selectedUser.username === myUsername}
                            on:click={setRank}>Change rank to {RANKS.find((r) => r.id === rankDraft)?.name}</button>
                    </div>
                {/if}

                {#if !selectedIsOwner && can("manage_permissions") && permState}
                    <h4>Permissions for {selectedUser.username}</h4>
                    <p class="cc-help">
                        Each permission follows the {permState.role} role by default. Choose
                        <strong>Grant</strong> to give it anyway, or <strong>Revoke</strong> to take it
                        away even if their role includes it. “Effective” is what they will actually be able to do.
                    </p>
                    <div class="cc-perms">
                        {#each catalogue as entry}
                            <div class="cc-perm">
                                <div class="cc-perm-main">
                                    <strong>{entry.label}</strong>
                                    <code>{entry.id}</code>
                                    <small>{entry.description}</small>
                                    <small>Role default: {permState.roleDefaults.includes(entry.id) ? "yes" : "no"} ·
                                        Effective: <strong>{draftEffective(entry.id) ? "yes" : "no"}</strong></small>
                                </div>
                                <select bind:value={permDraft[entry.id]} aria-label={`Permission ${entry.label}`}>
                                    <option value="default">Role default</option>
                                    <option value="grant">Grant</option>
                                    <option value="revoke">Revoke</option>
                                </select>
                            </div>
                        {/each}
                    </div>
                    <button class="cc-btn cc-primary" disabled={busy} on:click={savePermissions}>Save permissions</button>
                {/if}

                {#if canEditSelectedBadges}
                    <h4>Badges</h4>
                    {#if selectedIsOwner && selectedIsSelf}
                        <p class="cc-help">These are your own badges — as the owner you can
                        award or remove them here. Nobody else can change your badges.</p>
                    {/if}
                    <div class="cc-badges">
                        {#each BADGE_CATALOGUE as badge}
                            <label class="cc-badge-option" title={`${badge.description}${badge.how ? " " + badge.how : ""}`}>
                                <input type="checkbox" checked={badgeDraft.includes(badge.id)}
                                    on:change={(e) => toggleBadge(badge.id, e.target.checked)} />
                                <img src={`/badges/${badge.image}.png`} alt="" width="24" height="24" />
                                <span>{badge.name}</span>
                            </label>
                        {/each}
                    </div>
                    <button class="cc-btn cc-primary" disabled={busy} on:click={saveBadges}>Save badges</button>
                {/if}

                {#if !selectedIsOwner && can("ban_users")}
                    <h4>Ban / suspend</h4>
                    {#if selectedUser.banned}
                        <button class="cc-btn" disabled={busy} on:click={unbanUser}>Unban {selectedUser.username}</button>
                    {:else}
                        <label>Reason <input type="text" maxlength="500" bind:value={banReason} placeholder="Why are they being banned?" /></label>
                        <label>Duration in days (blank = permanent) <input type="number" min="0" step="1" bind:value={banDays} placeholder="e.g. 7" /></label>
                        <button class="cc-btn cc-danger" disabled={busy} on:click={banUser}>Ban {selectedUser.username}</button>
                    {/if}
                {/if}

                {#if !selectedIsOwner && can("reset_passwords")}
                    <h4>Password</h4>
                    <p class="cc-help">Sets a temporary password, signs them out everywhere, and forces a change on next sign-in.</p>
                    <button class="cc-btn" disabled={busy} on:click={resetPassword}>Reset password</button>
                    {#if tempPassword}
                        <p class="cc-feedback cc-ok">Temporary password for {selectedUser.username}: <code>{tempPassword}</code><br />
                        Copy it now and give it to them safely — it will not be shown again.</p>
                    {/if}
                {/if}

                {#if !selectedIsOwner && can("delete_users")}
                    <h4>Danger zone</h4>
                    <button class="cc-btn cc-danger" disabled={busy} on:click={deleteUser}>Delete {selectedUser.username} permanently</button>
                {/if}
            </article>
        {/if}
    {/if}

    {#if section === "projects"}
        <div class="cc-row">
            <input type="search" placeholder="Search project titles…" bind:value={projectSearch}
                on:keydown={(e) => e.key === "Enter" && loadProjects(1)} aria-label="Search projects" />
            <button class="cc-btn" disabled={busy} on:click={() => loadProjects(1)}>Search</button>
        </div>
        {#if projects}
            <div class="cc-list">
                {#each projects as project}
                    <article class="cc-item cc-item-static">
                        <span class="cc-item-main">
                            <strong>{project.title}</strong>
                            <span class="cc-badge">{project.isPublic ? "public" : "private"}</span>
                            {#if project.featured}<span class="cc-badge">featured</span>{/if}
                            {#if project.rejected}<span class="cc-badge cc-badge-red">rejected</span>{/if}
                            <small>by {project.author} · {fmtDate(project.created_at)} · {project.like_count} loves · {project.comment_count} comments</small>
                        </span>
                        <span class="cc-actions">
                            <a class="cc-btn" href={`/project?id=${project.id}`}>{project.isPublic ? "Open" : "View private (audit-logged)"}</a>
                            {#if can("feature_projects")}
                                {#if project.featured}
                                    <button class="cc-btn" disabled={busy} on:click={() => projectAction(project, "manualfeature", false, null, "Unfeatured.")}>Unfeature</button>
                                {:else}
                                    <button class="cc-btn" disabled={busy} on:click={() => projectAction(project, "manualfeature", true, null, "Featured on the homepage.")}>Feature</button>
                                {/if}
                                <button class="cc-btn" disabled={busy} on:click={() => projectAction(project, "setCanBeFeatured", !project.canBeFeatured, null, project.canBeFeatured ? "This project can no longer be featured." : "This project can be featured again.")}>
                                    {project.canBeFeatured ? "Block featuring" : "Allow featuring"}
                                </button>
                            {/if}
                            {#if can("delete_projects")}
                                {#if project.rejected}
                                    <button class="cc-btn" disabled={busy} on:click={() => projectAction(project, "restore", true, `Restore "${project.title}"? It becomes public again.`, "Project restored.")}>Restore</button>
                                {:else}
                                    <button class="cc-btn" disabled={busy} on:click={() => projectAction(project, "softreject", true, `Reject "${project.title}"? It will be hidden from the public.`, "Project rejected.")}>Reject</button>
                                {/if}
                                <button class="cc-btn cc-danger" disabled={busy} on:click={() => deleteProject(project)}>Delete</button>
                            {/if}
                        </span>
                    </article>
                {:else}
                    <p class="cc-help">No projects match.</p>
                {/each}
            </div>
            <div class="cc-row">
                <button class="cc-btn" disabled={busy || projectsPage <= 1} on:click={() => loadProjects(projectsPage - 1)}>← Prev</button>
                <span>Page {projectsPage} of {projectsPages}</span>
                <button class="cc-btn" disabled={busy || projectsPage >= projectsPages} on:click={() => loadProjects(projectsPage + 1)}>Next →</button>
            </div>
        {/if}
    {/if}

    {#if section === "comments"}
        <div class="cc-row">
            <input type="search" placeholder="Search comment text…" bind:value={commentSearch}
                on:keydown={(e) => e.key === "Enter" && loadComments(1)} aria-label="Search comments" />
            <button class="cc-btn" disabled={busy} on:click={() => loadComments(1)}>Search</button>
        </div>
        {#if comments}
            <div class="cc-list">
                {#each comments as comment}
                    <article class="cc-item cc-item-static">
                        <span class="cc-item-main">
                            <span>{comment.body}</span>
                            <small>by {comment.author} on {comment.project_title || `project ${comment.project_id}`} · {fmtDate(comment.created_at)}</small>
                        </span>
                        <span class="cc-actions">
                            <a class="cc-btn" href={`/project?id=${comment.project_id}`}>Project</a>
                            <button class="cc-btn cc-danger" disabled={busy} on:click={() => deleteComment(comment)}>Delete</button>
                        </span>
                    </article>
                {:else}
                    <p class="cc-help">No comments match.</p>
                {/each}
            </div>
            <div class="cc-row">
                <button class="cc-btn" disabled={busy || commentsPage <= 1} on:click={() => loadComments(commentsPage - 1)}>← Prev</button>
                <span>Page {commentsPage} of {commentsPages}</span>
                <button class="cc-btn" disabled={busy || commentsPage >= commentsPages} on:click={() => loadComments(commentsPage + 1)}>Next →</button>
            </div>
        {/if}
    {/if}

    {#if section === "communities"}
        <div class="cc-row">
            <input type="search" placeholder="Search communities…" bind:value={communitySearch}
                on:keydown={(e) => e.key === "Enter" && loadCommunities(1)} aria-label="Search communities" />
            <button class="cc-btn" disabled={busy} on:click={() => loadCommunities(1)}>Search</button>
        </div>
        {#if communities}
            <div class="cc-list">
                {#each communities as community}
                    <article class="cc-item cc-item-static">
                        <span class="cc-item-main">
                            <strong>{community.name}</strong>
                            <span class="cc-badge">{community.isPublic ? "public" : "invite-only"}</span>
                            <small>owner {community.owner} · {community.member_count} members · {community.channel_count} channels · {community.message_count} messages</small>
                            {#if community.description}<small>{community.description}</small>{/if}
                        </span>
                        <span class="cc-actions">
                            <a class="cc-btn" href={`/community?id=${community.id}`}>{community.isPublic ? "Open" : "View invite-only (audit-logged)"}</a>
                            <button class="cc-btn" disabled={busy} on:click={() => loadCommunityMessages(community)}>Messages</button>
                            <button class="cc-btn cc-danger" disabled={busy} on:click={() => deleteCommunity(community)}>Delete</button>
                        </span>
                    </article>
                {:else}
                    <p class="cc-help">No communities match.</p>
                {/each}
            </div>
            <div class="cc-row">
                <button class="cc-btn" disabled={busy || communitiesPage <= 1} on:click={() => loadCommunities(communitiesPage - 1)}>← Prev</button>
                <span>Page {communitiesPage} of {communitiesPages}</span>
                <button class="cc-btn" disabled={busy || communitiesPage >= communitiesPages} on:click={() => loadCommunities(communitiesPage + 1)}>Next →</button>
            </div>
        {/if}
        {#if messagesFor && communityMessages}
            <h3>Recent messages in {messagesFor.name}</h3>
            <div class="cc-list">
                {#each communityMessages as message}
                    <article class="cc-item cc-item-static">
                        <span class="cc-item-main">
                            <span>{message.body}</span>
                            <small>by {message.author} in #{message.channel_name || message.channel_id} · {fmtDate(message.created_at)}</small>
                        </span>
                        <button class="cc-btn cc-danger" disabled={busy} on:click={() => deleteCommunityMessage(message)}>Delete</button>
                    </article>
                {:else}
                    <p class="cc-help">No messages yet.</p>
                {/each}
            </div>
        {/if}
    {/if}

    {#if section === "reports"}
        <div class="cc-row">
            <select bind:value={reportsFilter} aria-label="Report filter">
                <option value="open">Open reports</option>
                <option value="resolved">Closed reports</option>
                <option value="all">All reports</option>
            </select>
            <button class="cc-btn" disabled={busy} on:click={() => loadReports(1)}>Load</button>
        </div>
        {#if reports}
            <div class="cc-list">
                {#each reports as report}
                    <article class="cc-item cc-item-static">
                        <span class="cc-item-main">
                            <strong>{report.type}: {report.target_id}</strong>
                            {#if report.resolved}<span class="cc-badge">closed</span>{/if}
                            <span>{report.reason}</span>
                            <small>reported by {report.reporter || "(deleted user)"} · {fmtDate(report.created_at)}</small>
                        </span>
                        {#if can("act_reports") && !report.resolved}
                            <button class="cc-btn" disabled={busy} on:click={() => resolveReport(report)}>Close report</button>
                        {/if}
                    </article>
                {:else}
                    <p class="cc-help">Nothing here — nice and quiet.</p>
                {/each}
            </div>
            <div class="cc-row">
                <button class="cc-btn" disabled={busy || reportsPage <= 1} on:click={() => loadReports(reportsPage - 1)}>← Prev</button>
                <span>Page {reportsPage} of {reportsPages}</span>
                <button class="cc-btn" disabled={busy || reportsPage >= reportsPages} on:click={() => loadReports(reportsPage + 1)}>Next →</button>
            </div>
        {/if}
    {/if}

    {#if section === "settings" && settings}
        <p class="cc-help">These switches affect the whole site straight away. People with the Site settings permission can still upload while uploading is off, so you can test things.</p>
        <div class="cc-list">
            <article class="cc-item cc-item-static">
                <span class="cc-item-main"><strong>Project uploading</strong>
                    <small>{settings.uploading ? "Users can share/upload projects." : "Uploading is paused for regular users."}</small></span>
                <button class="cc-btn" disabled={busy} on:click={() => setSetting("uploading", !settings.uploading, "project uploading")}>
                    {settings.uploading ? "Turn off" : "Turn on"}</button>
            </article>
            <article class="cc-item cc-item-static">
                <span class="cc-item-main"><strong>Project viewing</strong>
                    <small>{settings.viewing ? "Projects can be viewed normally." : "Only owners and report-viewers can open projects."}</small></span>
                <button class="cc-btn" disabled={busy} on:click={() => setSetting("viewing", !settings.viewing, "project viewing")}>
                    {settings.viewing ? "Turn off" : "Turn on"}</button>
            </article>
            <article class="cc-item cc-item-static">
                <span class="cc-item-main"><strong>New accounts</strong>
                    <small>{settings.accountCreation ? "People can sign up." : "Sign-ups are paused (existing users can still sign in)."}</small></span>
                <button class="cc-btn" disabled={busy} on:click={() => setSetting("accountCreation", !settings.accountCreation, "new accounts")}>
                    {settings.accountCreation ? "Turn off" : "Turn on"}</button>
            </article>
        </div>
        <p class="cc-help">The profanity list and data export are in “Site tools &amp; errors” below.</p>
    {/if}

    {#if section === "audit"}
        <div class="cc-row">
            <input type="search" placeholder="Search actor, action or target…" bind:value={auditSearch}
                on:keydown={(e) => e.key === "Enter" && loadAudit(1)} aria-label="Search audit log" />
            <button class="cc-btn" disabled={busy} on:click={() => loadAudit(1)}>Search</button>
        </div>
        {#if auditEntries}
            <div class="cc-list">
                {#each auditEntries as entry}
                    <article class="cc-item cc-item-static">
                        <span class="cc-item-main">
                            <span><strong>{entry.actor_name}</strong> · {entry.action}
                                {#if entry.target_type}· {entry.target_type} {entry.target_id}{/if}</span>
                            {#if entry.details}<small>{entry.details}</small>{/if}
                            <small>{fmtDate(entry.created_at)}</small>
                        </span>
                    </article>
                {:else}
                    <p class="cc-help">No panel actions recorded yet.</p>
                {/each}
            </div>
            <div class="cc-row">
                <button class="cc-btn" disabled={busy || auditPage <= 1} on:click={() => loadAudit(auditPage - 1)}>← Prev</button>
                <span>Page {auditPage} of {auditPages}</span>
                <button class="cc-btn" disabled={busy || auditPage >= auditPages} on:click={() => loadAudit(auditPage + 1)}>Next →</button>
            </div>
        {/if}
    {/if}

    {#if section === "errors"}
        <button class="cc-btn" disabled={busy} on:click={loadErrors}>Reload errors</button>
        {#if errors}
            <div class="cc-list">
                {#each errors as err}
                    <article class="cc-item cc-item-static">
                        <span class="cc-item-main">
                            <code>{fmtDate(err.created_at)} {err.method} {err.route}</code>
                            <span>{err.message}</span>
                        </span>
                    </article>
                {:else}
                    <p class="cc-help">No errors recorded. Nice.</p>
                {/each}
            </div>
        {/if}
    {/if}
</div>

<style>
    .cc { max-width: 920px; margin: 0 auto; padding: 16px; box-sizing: border-box; }
    .cc-help { opacity: 0.85; }
    .cc-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
    .cc-tab { border: 2px solid rgba(127, 127, 127, 0.4); background: transparent; color: inherit;
        border-radius: 999px; padding: 8px 14px; font-weight: bold; cursor: pointer; }
    .cc-tab[data-active="true"] { background: #0e7c86; border-color: #0e7c86; color: white; }
    .cc-feedback { padding: 12px 16px; border-radius: 10px; font-weight: bold; overflow-wrap: anywhere; }
    .cc-ok { background: #d9f2e2; color: #14532d; }
    .cc-error { background: #fde2e2; color: #7f1d1d; }
    .cc-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 10px 0; }
    .cc-btn { border: 2px solid rgba(127, 127, 127, 0.4); background: transparent; color: inherit;
        border-radius: 999px; padding: 7px 14px; font-weight: bold; cursor: pointer; text-decoration: none; }
    .cc-btn:disabled { opacity: 0.45; cursor: default; }
    .cc-primary { background: #0e7c86; border-color: #0e7c86; color: white; }
    .cc-danger { background: #b91c1c; border-color: #b91c1c; color: white; }
    .cc-list { display: flex; flex-direction: column; gap: 8px; margin: 10px 0; }
    .cc-item { display: flex; gap: 10px; align-items: center; text-align: left; width: 100%;
        border: 1px solid rgba(127, 127, 127, 0.35); background: transparent; color: inherit;
        border-radius: 12px; padding: 10px 12px; box-sizing: border-box; }
    button.cc-item { cursor: pointer; }
    .cc-item[data-active="true"] { border-color: #0e7c86; box-shadow: 0 0 0 2px #0e7c86 inset; }
    .cc-item-main { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .cc-actions { display: flex; flex-wrap: wrap; gap: 6px; }
    .cc-badge { display: inline-block; border-radius: 999px; padding: 1px 8px; margin-left: 6px;
        background: rgba(14, 124, 134, 0.18); font-size: 0.8em; font-weight: bold; vertical-align: middle; }
    .cc-badge-red { background: rgba(185, 28, 28, 0.2); }
    .cc-rank { display: inline-flex; flex-direction: column; align-items: flex-start; vertical-align: middle; }
    .cc-rank-sublabel { display: block; opacity: 0.75; font-size: 0.78em; font-weight: normal; line-height: 1.3; margin: 1px 0 0 6px; }
    .cc-card { border: 1px solid rgba(127, 127, 127, 0.35); border-radius: 14px; padding: 16px; margin-top: 16px; }
    .cc-card label { display: block; margin: 8px 0; font-weight: bold; }
    .cc-card input[type="text"], .cc-card input[type="email"], .cc-card input[type="number"],
    .cc-card textarea, .cc-row input[type="search"], .cc-row select {
        display: block; width: 100%; max-width: 560px; box-sizing: border-box; margin-top: 4px;
        padding: 9px 11px; border-radius: 9px; border: 1px solid rgba(127, 127, 127, 0.5);
        background: transparent; color: inherit; font: inherit; }
    .cc-row input[type="search"] { width: auto; flex: 1; min-width: 200px; margin-top: 0; }
    .cc-row select { width: auto; margin-top: 0; }
    .cc-perms { display: flex; flex-direction: column; gap: 8px; margin: 10px 0; }
    .cc-perm { display: flex; gap: 12px; align-items: center; justify-content: space-between;
        border: 1px solid rgba(127, 127, 127, 0.3); border-radius: 10px; padding: 10px 12px; }
    .cc-perm-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .cc-perm select { padding: 8px; border-radius: 8px; font: inherit; }
    .cc-rank-option { display: flex !important; gap: 8px; align-items: flex-start; font-weight: normal !important; margin: 8px 0; }
    .cc-rank-option small { display: block; opacity: .8; margin-top: 2px; }
    .cc-badges { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 6px; margin: 10px 0; }
    .cc-badge-option { display: flex !important; align-items: center; gap: 8px; font-weight: normal !important;
        border: 1px solid rgba(127, 127, 127, 0.3); border-radius: 9px; padding: 7px 9px; margin: 0 !important; }
    @media (max-width: 640px) {
        .cc { padding: 10px; }
        .cc-item { flex-wrap: wrap; }
        .cc-perm { flex-direction: column; align-items: stretch; }
    }
</style>
