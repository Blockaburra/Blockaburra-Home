<script>
    import { onMount } from "svelte";
    import Authentication from "../../resources/authentication.js";
    import AutoTranslate from "../../resources/autoTranslate.js";
    import ProjectApi, { emitUnreadCountChanged } from "../../resources/projectapi.js";
    import * as FileSaver from "file-saver";

    import { PUBLIC_API_URL, PUBLIC_STUDIO_URL } from "$env/static/public";

    const ProjectClient = new ProjectApi();

    // Components
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";
    import Button from "$lib/Button/Button.svelte";
    import LoadingSpinner from "$lib/LoadingSpinner/Spinner.svelte";
    import StatusAlert from "$lib/Alert/StatusAlert.svelte";
    import ProfileBadge from "$lib/Badge.svelte";
    // translations
    import LocalizedText from "$lib/LocalizedText/Node.svelte";
    import AutoLocalizedText from "$lib/AutoLocalizedText/Node.svelte";
    import TranslationHandler from "../../resources/translations.js";
    import Language from "../../resources/language.js";

    // Icons
    import PenguinConfusedSVG from "../../resources/icons/Penguin/confused.svelte";

    let messages = [];
    let error = null;
    let loggedIn = null;
    let page = 0;
    let pageUpdateCount = 0;
    let pageIsLast = false;
    let canAutoTranslate = false;
    let autoTranslationCode = "en";

    const now = Date.now();
    let lastPolicyRead = {
        privacyPolicy: now,
        TOS: now,
        guidelines: now,
    };

    let lastPolicyUpdate = {
        privacyPolicy: now,
        TOS: now,
        guidelines: now,
    };

    const disputeTexts = {};
    const autoTranslations = {};

    let currentLang = "en";
    onMount(() => {
        Language.forceUpdate();
        canAutoTranslate = true;
        autoTranslationCode = navigator.language;
    });
    Language.onChange((lang) => {
        currentLang = lang;
    });

    function fetchNewMessages() {
        ProjectClient.getMyMessages(page).then((messagess) => {
            if (messagess.length <= 0) {
                pageIsLast = true;
                return;
            }
            if (messagess.length < 20) {
                pageIsLast = true;
            }
            messages.push(...messagess);
            pageUpdateCount += 1;
            // messages = messagess;
        });
    }

    function updateGuidelinesMessages() {
        const messages = [];

        if (lastPolicyUpdate.privacyPolicy > lastPolicyRead.privacyPolicy) {
            messages.push({
                message: {
                    type: "privacyPolicy",
                },
                id: "privacyPolicy",
            });
        }
        if (lastPolicyUpdate.TOS > lastPolicyRead.TOS) {
            messages.push({
                message: {
                    type: "TOS",
                },
                id: "TOS",
            });
        }
        if (lastPolicyUpdate.guidelines > lastPolicyRead.guidelines) {
            messages.push({
                message: {
                    type: "guidelines",
                },
                id: "guidelines",
            });
        }

        return messages;
    }

    function loggedInChange(username, privateCode) {
        if (username) ProjectClient.setUsername(username);
        if (privateCode) ProjectClient.setToken(privateCode);
        messages = [];
        ProjectClient.getMyMessages(0)
            .then((messagess) => {
                messagess = [].concat(updateGuidelinesMessages(), messagess);

                if (messagess.length <= 0) {
                    messages = ["notfound"];
                    return;
                }

                messages = messagess;
                if (messages.length < 20) {
                    pageIsLast = true;
                }
            })
            .catch((err) => {
                error = TranslationHandler.text("generic.error", currentLang);
                console.error(err);
            });
    }
    // function deleteProject(id, name) {
    //     const code = prompt(
    //         String(
    //             TranslationHandler.text("mystuff.confirm.delete", currentLang)
    //         )
    //             .replace("$2", id)
    //             .replace("$1", name)
    //     );
    //     if (String(code).replace(/[^0-9]*/gim, "") !== String(id)) {
    //         return;
    //     }
    //     ProjectClient.deleteProject(id).then(loggedInChange);
    // }
    const downloadRejectedProject = async (projectId) => {
        try {
            const projectFile =
                await ProjectClient.downloadHardRejectedProject(projectId);
            FileSaver.saveAs(
                new Blob([projectFile]),
                `Project_${projectId}.pmp`,
            );
        } catch (err) {
            console.error(err);
            alert(`Failed to download the project; ${err}`);
        }
    };

    onMount(async () => {
        const username = localStorage.getItem("username");
        const token = localStorage.getItem("token");
        if (!token || !username) {
            loggedIn = false;
            return;
        }

        ProjectClient.getLastPolicyUpdate().then((lastUpdate) => {
            lastPolicyUpdate = lastUpdate;
        });

        Authentication.usernameFromCode(username, token)
            .then(({ lastPolicyRead: _lastPolicyRead }) => {
                loggedIn = true;

                lastPolicyRead = _lastPolicyRead;

                loggedInChange(username, token);
                loadSupport();
                if (new URLSearchParams(location.search).get("support") === "new") {
                    setTimeout(() => document.getElementById("support-new")?.scrollIntoView({ behavior: "smooth" }), 300);
                }
            })
            .catch(() => {
                loggedIn = false;
            });
    });

    function markPolicyAsRead(policy) {
        ProjectClient.markPolicyAsRead(policy).then(() => {
            lastPolicyRead[policy] = Date.now();
        });
    }

    function askForLogin() {
        Authentication.authenticate(false);
    }
    let readMessages = [];
    function markAsRead(id) {
        if (id && readMessages.includes(id)) {
            console.log("skipped");
            return;
        }
        if (id) {
            if (messages.some((message) => message.id === id && message.read)) {
                console.log("skipped");
                return;
            }
        }

        if (id === "privacyPolicy" || id === "TOS" || id === "guidelines") {
            markPolicyAsRead(id);
        } else {
            ProjectClient.readMessage(id);
        }

        if (id) {
            readMessages.push(id);
            messages = messages.map((m) => m.id === id ? { ...m, read: true } : m);
        } else {
            readMessages = [].concat(
                readMessages,
                messages.map((message) => message.id),
            );
        }
        readMessages = readMessages;
    }

    function markAllMessagesAsRead() {
        markPolicyAsRead("privacyPolicy");
        markPolicyAsRead("TOS");
        markPolicyAsRead("guidelines");

        ProjectClient.markAllMessagesAsRead();

        readMessages = readMessages.concat(
            messages.map((message) => message.id),
        );
        messages = messages.map((m) => ({ ...m, read: true }));
        pageUpdateCount += 1;
    }

    function disputeMessage(id) {
        if (
            !confirm(
                TranslationHandler.text(
                    "messages.alert.staff.reply.confirm",
                    currentLang,
                ),
            )
        ) {
            return;
        }
        const text = disputeTexts[id];
        if (!text) return;
        ProjectClient.disputeMessage(id, text).then(location.reload);
    }

    function unixToDisplayDate(unix) {
        unix = Number(unix);
        return `${new Date(unix).toLocaleString([], {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "numeric",
            hour12: true,
        })}`;
    }

    Authentication.onLogout(() => {
        loggedIn = false;
    });
    Authentication.onAuthentication((username, privateCode) => {
        loggedIn = true;
        loggedInChange(username, privateCode);
    });


    // ----- Support conversations (user <-> Blockaburra team only) -----
    let supportThreads = [];
    let supportStaff = false;
    let supportOpen = null; // {thread, messages}
    let supportSubject = "";
    let supportText = "";
    let supportReply = "";
    let supportBusy = false;
    let supportNotice = "";
    function supportHeaders() {
        return { "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token") || ""}` };
    }
    async function loadSupport() {
        try {
            const res = await fetch(`${PUBLIC_API_URL}/api/v1/support/threads?all=1`,
                { headers: supportHeaders() });
            if (!res.ok) return;
            const data = await res.json();
            supportThreads = data.threads || [];
            supportStaff = Boolean(data.staff);
        } catch {}
    }
    async function openSupportThread(id) {
        const res = await fetch(`${PUBLIC_API_URL}/api/v1/support/thread?id=${id}`,
            { headers: supportHeaders() });
        if (res.ok) {
            supportOpen = await res.json();
            // Opening the thread marked its notifications read server-side.
            emitUnreadCountChanged(supportOpen.unreadCount);
        }
    }
    async function startSupport() {
        if (!supportText.trim() || supportBusy) return;
        supportBusy = true; supportNotice = "";
        try {
            const res = await fetch(`${PUBLIC_API_URL}/api/v1/support/threads`, {
                method: "POST", headers: supportHeaders(),
                body: JSON.stringify({ subject: supportSubject, message: supportText }) });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || data.error || res.status);
            supportSubject = ""; supportText = "";
            supportNotice = "Sent! The Blockaburra team will reply here in Messages.";
            await loadSupport();
            await openSupportThread(data.threadId);
        } catch (e) { supportNotice = "Could not send: " + e.message; }
        supportBusy = false;
    }
    async function replySupport() {
        if (!supportOpen || !supportReply.trim() || supportBusy) return;
        supportBusy = true;
        try {
            const res = await fetch(`${PUBLIC_API_URL}/api/v1/support/reply`, {
                method: "POST", headers: supportHeaders(),
                body: JSON.stringify({ threadId: supportOpen.thread.id, message: supportReply }) });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || data.error || res.status);
            supportReply = "";
            await openSupportThread(supportOpen.thread.id);
            await loadSupport();
        } catch (e) { supportNotice = "Could not reply: " + e.message; }
        supportBusy = false;
    }
    async function setSupportStatus(status) {
        if (!supportOpen) return;
        await fetch(`${PUBLIC_API_URL}/api/v1/support/status`, {
            method: "POST", headers: supportHeaders(),
            body: JSON.stringify({ threadId: supportOpen.thread.id, status }) });
        await openSupportThread(supportOpen.thread.id);
        await loadSupport();
    }

    function autoTranslate(id, text) {
        AutoTranslate.translate(text, autoTranslationCode).then((text) => {
            autoTranslations[id] = text;
        });
    }
</script>

<svelte:head>
    <title>Blockaburra - Messages</title>
    <meta name="title" content="Blockaburra - Messages" />
    <meta property="og:title" content="Blockaburra - Messages" />
    <meta property="twitter:title" content="Blockaburra - Messages" />
    <meta name="description" content="See your messages or alerts." />
    <meta
        property="twitter:description"
        content="See your messages or alerts."
    />
    <meta property="og:url" content="https://blockaburra.pages.dev/messages" />
    <meta property="twitter:url" content="https://blockaburra.pages.dev/messages" />
</svelte:head>

<NavigationBar />

<div class="main">
    <NavigationMargin />

    <StatusAlert />

    <div class="section-info">
        <h1 style="margin-block: 0;">
            <LocalizedText
                text="Messages"
                key="messages.title"
                lang={currentLang}
            />
        </h1>
        <p>
            <LocalizedText
                text="Alerts from remixes, project activity and staff members."
                key="messages.description"
                lang={currentLang}
            />
        </p>
    </div>

    {#if loggedIn}
        <div class="support-box" id="support-new">
            <h2>💬 Talk to the Blockaburra team</h2>
            <p>Private support conversations with the admins and moderators.
               Only you and the team can see these — there are no direct
               messages between regular users on Blockaburra.</p>
            {#if supportNotice}<p class="support-notice">{supportNotice}</p>{/if}
            <input class="support-input" placeholder="Subject (optional)" bind:value={supportSubject} maxlength="120" />
            <textarea class="support-input" rows="3" placeholder="How can the team help?" bind:value={supportText}></textarea>
            <button class="support-send" on:click={startSupport} disabled={supportBusy || !supportText.trim()}>
                Start support conversation
            </button>
            {#if supportThreads.length}
                <h3>{supportStaff ? "Support conversations (all users)" : "Your support conversations"}</h3>
                {#each supportThreads as t}
                    <button class="support-thread" on:click={() => openSupportThread(t.id)}>
                        <b>{t.subject}</b>
                        {#if supportStaff}<span> — {t.username}</span>{/if}
                        <span class="support-status">{t.status}</span>
                        <span class="support-last">{t.lastMessage}</span>
                    </button>
                {/each}
            {/if}
            {#if supportOpen}
                <div class="support-open">
                    <h3>{supportOpen.thread.subject} ({supportOpen.thread.status})</h3>
                    {#each supportOpen.messages as m}
                        <div class="support-msg" data-staff={m.isStaff}>
                            <b>{m.isStaff ? "Blockaburra team" : m.senderName}:</b> {m.body}
                        </div>
                    {/each}
                    {#if supportOpen.thread.status === "open"}
                        <textarea class="support-input" rows="2" placeholder="Reply…" bind:value={supportReply}></textarea>
                        <button class="support-send" on:click={replySupport} disabled={supportBusy || !supportReply.trim()}>Send reply</button>
                        <button class="support-close" on:click={() => setSupportStatus("closed")}>Close conversation</button>
                    {:else}
                        <button class="support-close" on:click={() => setSupportStatus("open")}>Reopen conversation</button>
                    {/if}
                </div>
            {/if}
        </div>
    {/if}

    <div class="section-messages">
        {#if loggedIn === null}
            <div style="margin-top: 16px;">
                <LoadingSpinner enableTips={true} />
            </div>
        {:else if loggedIn === false}
            <div class="login-prompt">
                <p>
                    <LocalizedText
                        text="Please log in to view your messages."
                        key="messages.login"
                        lang={currentLang}
                    />
                </p>
                <Button on:click={askForLogin}>
                    <LocalizedText
                        text="Sign In"
                        key="navigation.login"
                        lang={currentLang}
                    />
                </Button>
            </div>
        {:else}
            {#key pageUpdateCount}
                {#if messages[0] !== "notfound"}
                    <div style="margin-top: 16px; width: 100%;" />
                    {#if messages.length > 0}
                        <div class="action-bar">
                            <Button on:click={() => markAllMessagesAsRead()}>
                                <LocalizedText
                                    text="Mark all as read"
                                    key="messages.markallread"
                                    lang={currentLang}
                                />
                            </Button>
                        </div>
                        <div style="margin-top: 16px; width: 100%;" />
                    {/if}
                    {#each messages as message}
                        <button
                            class="message"
                            data-moderator={message.message.type ===
                                "modresponse" ||
                                message.message.type === "modMessage" ||
                                message.message.type === "reject" ||
                                message.message.type === "removed" ||
                                message.message.type === "restored" ||
                                message.message.type === "ban" ||
                                message.message.type === "tempban" ||
                                message.message.type === "unban" ||
                                message.message.type === "disputeResponse"}
                            data-read={message.read === true ||
                                readMessages.includes(message.id)}
                            on:click={() => markAsRead(message.id)}
                        >
                            {#if message.message.type === "modresponse" || message.message.type === "modMessage" || message.message.type === "reject" || message.message.type === "removed" || message.message.type === "restored" || message.message.type === "ban" || message.message.type === "tempban" || message.message.type === "unban" || message.message.type === "disputeResponse"}
                                <h2>
                                    <LocalizedText
                                        text="Moderator Message"
                                        key="messages.moderatortitle"
                                        lang={currentLang}
                                    />
                                </h2>
                            {/if}
                            <!-- switch case would be ideal, but we dont have that -->
                            {#if message.message.type === "reject"}
                                <p>
                                    <b>
                                        {String(
                                            TranslationHandler.text(
                                                "messages.alert.staff.removed.title",
                                                currentLang,
                                            ),
                                        ).replace(
                                            "$1",
                                            message.message.project.title,
                                        )}
                                    </b>
                                </p>
                                <p>{message.message.message}</p>
                                {#if canAutoTranslate && !autoTranslations[message.id] && !autoTranslationCode.startsWith("en")}
                                    <br />
                                    <button
                                        class="fake-link"
                                        style="display:flex;align-items:center;"
                                        on:click={() =>
                                            autoTranslate(
                                                message.id,
                                                message.message.message,
                                            )}
                                    >
                                        <img
                                            src="/messagesstatic/translate.png"
                                            alt="Translate"
                                            width="30"
                                            height="30"
                                            style="margin-right:6px"
                                        />
                                        <LocalizedText
                                            text="If the moderator is not speaking your language, you may click here for an auto-translation."
                                            key="messages.alert.staff.translate1"
                                            lang={currentLang}
                                        />
                                    </button>
                                    <p>
                                        <LocalizedText
                                            text="Sorry for not having any human translation available! :("
                                            key="messages.alert.staff.translate2"
                                            lang={currentLang}
                                        />
                                    </p>
                                    <br />
                                {/if}
                                {#if autoTranslations[message.id]}
                                    <br />
                                    <p>{autoTranslations[message.id]}</p>
                                    <br />
                                {/if}
                                <p class="small">
                                    <b>
                                        {String(
                                            TranslationHandler.text(
                                                "messages.projectid",
                                                currentLang,
                                            ),
                                        ).replace(
                                            "$1",
                                            message.message.project.id,
                                        )}
                                    </b>
                                </p>
                                {#if message.message.hardReject === false}
                                    <h3>
                                        <a
                                            href="/edit?id={message.message
                                                .project.id}"
                                            style="display:flex;align-items:center;"
                                        >
                                            <img
                                                src="/pencil.png"
                                                alt="Edit"
                                                width="16"
                                                height="16"
                                                style="margin-right:6px"
                                            />
                                            <LocalizedText
                                                text="Edit Project"
                                                key="project.menu.project.edit"
                                                lang={currentLang}
                                            />
                                        </a>
                                    </h3>
                                {:else}
                                    <button
                                        class="fake-link"
                                        style="display:flex;align-items:center;"
                                        on:click={() =>
                                            downloadRejectedProject(
                                                message.message.project.id,
                                            )}
                                    >
                                        <img
                                            src="/messagesstatic/download.png"
                                            alt="Download"
                                            width="16"
                                            height="16"
                                            style="margin-right:6px"
                                        />
                                        <LocalizedText
                                            text="Download"
                                            key="messages.download"
                                            lang={currentLang}
                                        />
                                    </button>
                                {/if}
                            {:else if message.message.type === "removed"}
                                <p>
                                    <b>
                                        {String(
                                            TranslationHandler.text(
                                                "messages.alert.staff.removed.title",
                                                currentLang,
                                            ),
                                        ).replace("$1", message.message.title)}
                                    </b>
                                </p>
                                {message.message.message}
                                {#if canAutoTranslate && !autoTranslations[message.id] && !autoTranslationCode.startsWith("en")}
                                    <br />
                                    <button
                                        class="fake-link"
                                        style="display:flex;align-items:center;"
                                        on:click={() =>
                                            autoTranslate(
                                                message.id,
                                                message.message.message,
                                            )}
                                    >
                                        <img
                                            src="/messagesstatic/translate.png"
                                            alt="Translate"
                                            width="30"
                                            height="30"
                                            style="margin-right:6px"
                                        />
                                        <LocalizedText
                                            text="If the moderator is not speaking your language, you may click here for an auto-translation."
                                            key="messages.alert.staff.translate1"
                                            lang={currentLang}
                                        />
                                    </button>
                                    <p>
                                        <LocalizedText
                                            text="Sorry for not having any human translation available! :("
                                            key="messages.alert.staff.translate2"
                                            lang={currentLang}
                                        />
                                    </p>
                                    <br />
                                {/if}
                                {#if autoTranslations[message.id]}
                                    <br />
                                    <p>{autoTranslations[message.id]}</p>
                                    <br />
                                {/if}
                            {:else if message.message.type === "modMessage"}
                                {message.message.message}
                                {#if canAutoTranslate && !autoTranslations[message.id] && !autoTranslationCode.startsWith("en")}
                                    <br />
                                    <button
                                        class="fake-link"
                                        style="display:flex;align-items:center;"
                                        on:click={() =>
                                            autoTranslate(
                                                message.id,
                                                message.message.message,
                                            )}
                                    >
                                        <img
                                            src="/messagesstatic/translate.png"
                                            alt="Translate"
                                            width="30"
                                            height="30"
                                            style="margin-right:6px"
                                        />
                                        <LocalizedText
                                            text="If the moderator is not speaking your language, you may click here for an auto-translation."
                                            key="messages.alert.staff.translate1"
                                            lang={currentLang}
                                        />
                                    </button>
                                    <p>
                                        <LocalizedText
                                            text="Sorry for not having any human translation available! :("
                                            key="messages.alert.staff.translate2"
                                            lang={currentLang}
                                        />
                                    </p>
                                    <br />
                                {/if}
                                {#if autoTranslations[message.id]}
                                    <br />
                                    <p>{autoTranslations[message.id]}</p>
                                    <br />
                                {/if}
                            {:else if message.message.type === "projectFeatured"}
                                <p>
                                    <b>
                                        {String(
                                            TranslationHandler.text(
                                                "messages.alert.featured",
                                                currentLang,
                                            ),
                                        ).replace(
                                            "$1",
                                            message.message.project.title,
                                        )}
                                    </b> 🌟
                                </p>
                            {:else if message.message.type === "followerAdded"}
                                <a
                                    class="follower-added"
                                    href={`/profile?user=${message.message.user.username}`}
                                >
                                    <img
                                        src={`${PUBLIC_API_URL}/api/v1/users/getpfp?username=${message.message.user.username}`}
                                        alt=""
                                    />
                                    <span>
                                        {String(
                                            TranslationHandler.text(
                                                "messages.alert.followeradded",
                                                currentLang,
                                            ),
                                        ).replace(
                                            "$1",
                                            message.message.user.username,
                                        )}
                                    </span>
                                </a>
                            {:else if message.message.type === "newBadge"}
                                <div
                                    style="display:flex; flex-direction:row; align-items:center;"
                                >
                                    <p>
                                        {String(
                                            TranslationHandler.text(
                                                "messages.alert.badge",
                                                currentLang,
                                            ),
                                        ).replace(
                                            "$1",
                                            TranslationHandler.text(
                                                `profile.badge.${message.message.badge}`,
                                                currentLang,
                                            ),
                                        )}
                                    </p>
                                    <ProfileBadge
                                        badge={message.message.badge}
                                        {currentLang}
                                    />
                                </div>
                            {:else if message.message.type === "remix"}
                                <p>
                                    <a
                                        href={`/projects/${message.message.newProject.id}/editor`}
                                        target="_blank"
                                    >
                                        {String(
                                            TranslationHandler.text(
                                                "messages.alert.remix",
                                                currentLang,
                                            ),
                                        )
                                            .replace("$1", "__${{{___1")
                                            .replace("$2", "__${{{___2")
                                            .replace(
                                                "__${{{___1",
                                                message.message.oldProject
                                                    .title,
                                            )
                                            .replace(
                                                "__${{{___2",
                                                message.message.newProject
                                                    .title,
                                            )}
                                    </a>
                                </p>
                            {:else if message.message.type === "custom"}
                                <p>
                                    {message.message.text}
                                </p>
                                {#if canAutoTranslate && !autoTranslations[message.id] && !autoTranslationCode.startsWith("en")}
                                    <br />
                                    <button
                                        class="fake-link"
                                        style="display:flex;align-items:center;"
                                        on:click={() =>
                                            autoTranslate(
                                                message.id,
                                                message.message.text,
                                            )}
                                    >
                                        <img
                                            src="/messagesstatic/translate.png"
                                            alt="Translate"
                                            width="30"
                                            height="30"
                                            style="margin-right:6px"
                                        />
                                        <LocalizedText
                                            text="If the moderator is not speaking your language, you may click here for an auto-translation."
                                            key="messages.alert.staff.translate1"
                                            lang={currentLang}
                                        />
                                    </button>
                                    <p>
                                        <LocalizedText
                                            text="Sorry for not having any human translation available! :("
                                            key="messages.alert.staff.translate2"
                                            lang={currentLang}
                                        />
                                    </p>
                                    <br />
                                {/if}
                                {#if autoTranslations[message.id]}
                                    <br />
                                    <p>{autoTranslations[message.id]}</p>
                                    <br />
                                {/if}
                            {:else if message.message.type === "restored"}
                                <p>
                                    {String(
                                        TranslationHandler.text(
                                            "messages.alert.staff.restoredproject2.title",
                                            currentLang,
                                        ),
                                    ).replace(
                                        "$1",
                                        message.message.project.title,
                                    )}
                                </p>
                                <p>
                                    <a
                                        href={`/projects/${message.message.project.id}/editor`}
                                        target="_blank"
                                    >
                                        <LocalizedText
                                            text="Open in new tab"
                                            key="uploading.guidelines.newtab"
                                            lang={currentLang}
                                        />
                                    </a>
                                </p>
                            {:else if message.message.type === "ban"}
                                <h3>
                                    <LocalizedText
                                        text="Your account has been banned from uploading projects and other features. You can continue to use the editor or view other people's projects though."
                                        key="messages.alert.staff.banned.title"
                                        lang={currentLang}
                                    />
                                </h3>
                                <p>
                                    <b>
                                        <LocalizedText
                                            text="Reason:"
                                            key="messages.alert.staff.reason"
                                            lang={currentLang}
                                        />
                                    </b>
                                </p>
                                <p>{message.message.reason}</p>
                                {#if canAutoTranslate && !autoTranslations[message.id] && !autoTranslationCode.startsWith("en")}
                                    <br />
                                    <button
                                        class="fake-link"
                                        style="display:flex;align-items:center;"
                                        on:click={() =>
                                            autoTranslate(
                                                message.id,
                                                message.message.reason,
                                            )}
                                    >
                                        <img
                                            src="/messagesstatic/translate.png"
                                            alt="Translate"
                                            width="30"
                                            height="30"
                                            style="margin-right:6px"
                                        />
                                        <LocalizedText
                                            text="If the moderator is not speaking your language, you may click here for an auto-translation."
                                            key="messages.alert.staff.translate1"
                                            lang={currentLang}
                                        />
                                    </button>
                                    <p>
                                        <LocalizedText
                                            text="Sorry for not having any human translation available! :("
                                            key="messages.alert.staff.translate2"
                                            lang={currentLang}
                                        />
                                    </p>
                                    <br />
                                {/if}
                                {#if autoTranslations[message.id]}
                                    <br />
                                    <p>{autoTranslations[message.id]}</p>
                                    <br />
                                {/if}
                            {:else if message.message.type === "tempban"}
                                <h3>
                                    <LocalizedText
                                        text="Your account has been banned from uploading projects and other features. You can continue to use the editor or view other people's projects though."
                                        key="messages.alert.staff.banned.title"
                                        lang={currentLang}
                                    />
                                </h3>
                                <p>
                                    <b>
                                        <LocalizedText
                                            text="Reason:"
                                            key="messages.alert.staff.reason"
                                            lang={currentLang}
                                        />
                                    </b>
                                </p>
                                <p>{message.message.reason}</p>
                                <p>
                                    <b>
                                        {String(
                                            TranslationHandler.text(
                                                `account.settings.standing.dateunban`,
                                                currentLang,
                                            ) ||
                                                TranslationHandler.text(
                                                    `account.settings.standing.dateunban`,
                                                    "en",
                                                ) ||
                                                "Unban Date: {{DATE}}",
                                        ).replace(
                                            "{{DATE}}",
                                            new Date(
                                                message.message.time +
                                                    Date.now(),
                                            ).toLocaleDateString(currentLang, {
                                                year: "numeric",
                                                month: "long",
                                                day: "numeric",
                                                hour: "numeric",
                                            }),
                                        )}
                                    </b>
                                </p>
                                {#if canAutoTranslate && !autoTranslations[message.id] && !autoTranslationCode.startsWith("en")}
                                    <br />
                                    <button
                                        class="fake-link"
                                        style="display:flex;align-items:center;"
                                        on:click={() =>
                                            autoTranslate(
                                                message.id,
                                                message.message.reason,
                                            )}
                                    >
                                        <img
                                            src="/messagesstatic/translate.png"
                                            alt="Translate"
                                            width="30"
                                            height="30"
                                            style="margin-right:6px"
                                        />
                                        <LocalizedText
                                            text="If the moderator is not speaking your language, you may click here for an auto-translation."
                                            key="messages.alert.staff.translate1"
                                            lang={currentLang}
                                        />
                                    </button>
                                    <p>
                                        <LocalizedText
                                            text="Sorry for not having any human translation available! :("
                                            key="messages.alert.staff.translate2"
                                            lang={currentLang}
                                        />
                                    </p>
                                    <br />
                                {/if}
                                {#if autoTranslations[message.id]}
                                    <br />
                                    <p>{autoTranslations[message.id]}</p>
                                    <br />
                                {/if}
                            {:else if message.message.type === "unban"}
                                <p>
                                    <LocalizedText
                                        text="Your account has been unbanned. You may upload projects again."
                                        key="messages.alert.staff.unbanned.title"
                                        lang={currentLang}
                                    />
                                </p>
                            {:else if message.message.type === "disputeResponse"}
                                <h4>
                                    <LocalizedText
                                        text="Reply from a moderator:"
                                        key="messages.alert.staff.moderatorreply"
                                        lang={currentLang}
                                    />
                                </h4>
                                <p>
                                    {message.message.message}
                                    {#if canAutoTranslate && !autoTranslations[message.id] && !autoTranslationCode.startsWith("en")}
                                        <br />
                                        <button
                                            class="fake-link"
                                            style="display:flex;align-items:center;"
                                            on:click={() =>
                                                autoTranslate(
                                                    message.id,
                                                    message.message.message,
                                                )}
                                        >
                                            <img
                                                src="/messagesstatic/translate.png"
                                                alt="Translate"
                                                width="30"
                                                height="30"
                                                style="margin-right:6px"
                                            />
                                            <LocalizedText
                                                text="If the moderator is not speaking your language, you may click here for an auto-translation."
                                                key="messages.alert.staff.translate1"
                                                lang={currentLang}
                                            />
                                        </button>
                                        <p>
                                            <LocalizedText
                                                text="Sorry for not having any human translation available! :("
                                                key="messages.alert.staff.translate2"
                                                lang={currentLang}
                                            />
                                        </p>
                                        <br />
                                    {/if}
                                    {#if autoTranslations[message.id]}
                                        <br />
                                        <p>{autoTranslations[message.id]}</p>
                                        <br />
                                    {/if}
                                </p>
                                <!-- this is either not meant to show the user's dispute or it needs to be redone to show its specifically from the user -->
                                <!-- <p>
                                    <b>
                                        {String(
                                            TranslationHandler.textSafe(
                                                "messages.alert.staff.reply.original",
                                                currentLang,
                                                "Original Dispute:"
                                            )
                                        )}
                                    </b>
                                </p>
                                <p>
                                    {message.dispute}
                                    {#if canAutoTranslate && !autoTranslationCode.startsWith("en")}
                                        <br />
                                        <p style="display:flex;align-items:center;">
                                            <img
                                                src="/messagesstatic/translate.png"
                                                alt="Translate"
                                                width="30"
                                                height="30"
                                                style="margin-right:6px"
                                            />
                                            <AutoLocalizedText text={message.dispute} />
                                        </p>
                                        <br />
                                    {/if}
                                </p> -->
                            {:else if message.message.type === "privacyPolicy"}
                                <a href="/privacy">
                                    {String(
                                        TranslationHandler.text(
                                            `messages.alert.privacy`,
                                            currentLang,
                                        ) ||
                                            TranslationHandler.text(
                                                `messages.alert.privacy`,
                                                "en",
                                            ),
                                    ).replace(
                                        "{{PRIVACY_POLICY}}",
                                        TranslationHandler.text(
                                            "home.footer.sections.info.privacy",
                                            currentLang,
                                        ),
                                    )}
                                </a>
                            {:else if message.message.type === "guidelines"}
                                <a href="/guidelines/uploading">
                                    {String(
                                        TranslationHandler.text(
                                            `messages.alert.uploadingguidelines`,
                                            currentLang,
                                        ) ||
                                            TranslationHandler.text(
                                                `messages.alert.uploadingguidelines`,
                                                "en",
                                            ),
                                    ).replace(
                                        "{{UPLOADING_GUIDELINES}}",
                                        TranslationHandler.text(
                                            "home.footer.sections.info.guidelines",
                                            currentLang,
                                        ),
                                    )}
                                </a>
                            {:else if message.message.type === "TOS"}
                                <a href="/terms">
                                    {String(
                                        TranslationHandler.text(
                                            `messages.alert.terms`,
                                            currentLang,
                                        ) ||
                                            TranslationHandler.text(
                                                `messages.alert.terms`,
                                                "en",
                                            ),
                                    ).replace(
                                        "{{TERMS_OF_SERVICE}}",
                                        TranslationHandler.text(
                                            "home.footer.sections.info.terms",
                                            currentLang,
                                        ),
                                    )}
                                </a>
                            {:else}
                                <!-- what is this? -->
                                <p>
                                    Unknown Message;
                                    <LocalizedText
                                        text="An error occurred. Please try again later."
                                        key="generic.error"
                                        lang={currentLang}
                                    />
                                </p>
                            {/if}
                            {#if message.disputable}
                                <details>
                                    <summary>
                                        <b>
                                            {#if message.type === "disputeResponse" || message.message.type === "modMessage"}
                                                <LocalizedText
                                                    text="Reply"
                                                    key="messages.alert.staff.reply"
                                                    lang={currentLang}
                                                />
                                            {:else}
                                                <LocalizedText
                                                    text="If you feel this action was wrong, please reply here."
                                                    key="messages.alert.staff.dispute"
                                                    lang={currentLang}
                                                />
                                            {/if}
                                        </b>
                                    </summary>
                                    <div
                                        style="margin-top: 8px; width: 100%;"
                                    />
                                    <textarea
                                        bind:value={disputeTexts[message.id]}
                                    />
                                    <div
                                        style="margin-top: 8px; width: 100%;"
                                    />
                                    <div class="action-bar-full">
                                        <Button
                                            on:click={() =>
                                                disputeMessage(message.id)}
                                        >
                                            <LocalizedText
                                                text="Reply"
                                                key="messages.alert.staff.reply"
                                                lang={currentLang}
                                            />
                                        </Button>
                                    </div>
                                </details>
                            {/if}
                            {#if message.date}
                                <p class="message-date">
                                    {unixToDisplayDate(message.date)}
                                </p>
                            {/if}
                        </button>
                    {:else}
                        <!-- messages.length === 0 -->
                        <LoadingSpinner />
                    {/each}
                {:else}
                    <div>
                        <img src="/blockaburra-logo.svg" alt="Blockaburra kookaburra" style="height:12rem" />
                        <p>
                            <LocalizedText
                                text="Looks like your messages are all empty. You're all caught up!"
                                key="messages.empty"
                                lang={currentLang}
                            />
                        </p>
                    </div>
                {/if}
            {/key}
        {/if}
    </div>

    {#key pageUpdateCount}
        {#if messages[0] !== "notfound"}
            {#if !pageIsLast && messages.length > 0}
                <div style="height: 16px;" />
                <div class="more-messages-wrapper">
                    <Button
                        label="<img alt='More' src='/dropdown-caret-hd.png' width='20'></img>"
                        on:click={() => {
                            page += 1;
                            fetchNewMessages();
                        }}
                    />
                </div>
            {/if}
        {/if}
    {/key}

    <div style="height: 16px;" />
</div>

<style>
    * {
        font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
    }

    .main {
        position: absolute;
        left: 0px;
        top: 0px;
        width: 100%;
        min-width: 1000px;
    }

    .small {
        font-size: smaller;
        opacity: 0.6;
    }

    .section-info {
        background: #00c3ffad;
        height: 8rem;
        color: white;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        width: 100%;
        margin: 0;
    }
    .section-info h1 {
        margin-block: 0;
        margin-left: 32px;
    }
    .section-info p {
        margin-block-end: 0;
        margin-left: 32px;
    }
    .section-messages {
        margin: 0;
        width: 100%;
        display: flex;
        flex-direction: row;
        justify-content: center;
        flex-wrap: wrap;
    }

    .login-prompt {
        display: flex;
        flex-direction: column;
        margin-top: 16px;
        margin-bottom: 16px;
        align-items: center;
    }

    .more-messages-wrapper {
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
    }
    .action-bar {
        width: 80%;
        display: flex;
        flex-direction: row;
        justify-content: flex-end;
    }
    .action-bar-full {
        width: 100%;
        display: flex;
        flex-direction: row;
        justify-content: flex-end;
    }

    .message {
        background: rgba(30, 184, 255, 0.2);
        font-size: 0.85rem;
        padding: 12px 24px;
        border: 0;
        margin: 0;
        border-top: 1px solid rgba(0, 0, 0, 0.15);
        border-bottom: 1px solid rgba(0, 0, 0, 0.15);
        width: 80%;
        text-align: left;
        cursor: pointer;
        user-select: text;
    }
    .message p,
    .message h2 {
        cursor: text;
    }
    .message[data-moderator="true"] {
        margin-top: 22px;
        margin-bottom: 22px;
        border: 1px solid rgba(0, 0, 0, 0.15);
        border-radius: 6px;
    }
    .message[data-read="true"] {
        background: transparent;
    }
    :global(body.dark-mode) .message {
        border-top: 1px solid rgba(255, 255, 255, 0.5);
        border-bottom: 1px solid rgba(255, 255, 255, 0.5);
        color: white;
    }
    :global(body.dark-mode) .message[data-moderator="true"] {
        border: 1px solid rgba(255, 255, 255, 0.5);
    }
    :global(html[dir="rtl"]) .message {
        text-align: right;
    }

    .message-date {
        float: right;
        opacity: 0.5;
        font-size: 11px;
    }
    :global(html[dir="rtl"]) .message-date {
        float: left;
    }

    textarea {
        background: rgba(255, 255, 255, 0.85);
        width: 100%;
        resize: none;
        height: 100px;
        border-radius: 6px;
        border-style: dashed;
        border-color: rgba(0, 162, 255, 0.15);
        border-width: 2px;
    }
    textarea:focus {
        border-color: rgba(0, 162, 255, 0.35);
        outline: none;
    }
    :global(body.dark-mode) textarea {
        background: transparent;
        color: white;
    }

    :global(body.dark-mode) a {
        color: dodgerblue;
    }
    .fake-link {
        color: dodgerblue;
        text-decoration: underline;
        background: transparent;
        border: 0;
        padding: 0;
        margin: 0;
        cursor: pointer;
        font-size: 0.85rem;
    }

    .follower-added {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        text-decoration: none;
    }

    .follower-added img {
        height: 32px;
        aspect-ratio: 1;
        box-sizing: border-box;
        border: 1px solid black;
        border-radius: 4px;
    }
    :global(body.dark-mode) .follower-added img {
        border-color: white;
    }

    .follower-added span {
        color: black;
    }
    :global(body.dark-mode) .follower-added span {
        color: white;
    }
    .support-box { max-width: 760px; margin: 16px auto; padding: 16px; border: 2px solid #0e7c86;
        border-radius: 14px; text-align: left; line-height: 1.45; }
    .support-input { display: block; width: 100%; box-sizing: border-box; margin: 8px 0; padding: 10px;
        border-radius: 8px; border: 1px solid #999; font: inherit; }
    .support-send { background: #0e7c86; color: #fff; border: 0; padding: 10px 16px;
        border-radius: 10px; font-weight: bold; cursor: pointer; }
    .support-send:disabled { opacity: 0.5; cursor: default; }
    .support-close { margin-left: 8px; padding: 10px 14px; border-radius: 10px; cursor: pointer; }
    .support-thread { display: block; width: 100%; text-align: left; margin: 6px 0; padding: 10px;
        border-radius: 10px; border: 1px solid #bbb; background: transparent; cursor: pointer; font: inherit; }
    .support-status { float: right; text-transform: capitalize; opacity: 0.75; }
    .support-last { display: block; opacity: 0.75; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .support-msg { margin: 8px 0; padding: 10px; border-radius: 10px; background: rgba(14,124,134,0.10); }
    .support-msg[data-staff="true"] { background: rgba(224,138,46,0.16); }
    .support-notice { font-weight: bold; }
</style>
