<script>
    import { onMount } from "svelte";

    // Components
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";
    // translations
    import Language from "../../resources/language.js";
    import TranslationHandler from "../../resources/translations.js";
    // Shared badge catalogue (same data used on profiles and in the panel)
    import { BADGE_CATALOGUE, BADGE_CATEGORIES } from "../../resources/badges.js";

    let currentLang = "en";
    let search = "";
    onMount(() => {
        Language.forceUpdate();
    });
    Language.onChange((lang) => {
        currentLang = lang;
    });

    const badgeName = (badge) =>
        TranslationHandler.text(`profile.badge.${badge.id}`, currentLang) ||
        TranslationHandler.text(`profile.badge.${badge.id}`, "en") ||
        badge.name;

    $: query = search.trim().toLowerCase();
    // currentLang referenced so names re-localize when the language changes
    $: visible = (currentLang, BADGE_CATALOGUE.filter(
        (badge) =>
            !query ||
            badgeName(badge).toLowerCase().includes(query) ||
            badge.description.toLowerCase().includes(query) ||
            badge.category.toLowerCase().includes(query),
    ));
    $: grouped = BADGE_CATEGORIES.map((category) => ({
        category,
        badges: visible.filter((badge) => badge.category === category),
    })).filter((group) => group.badges.length > 0);
</script>

<svelte:head>
    <title>Blockaburra - Badges</title>
    <meta name="title" content="Blockaburra - Badges" />
    <meta property="og:title" content="Blockaburra - Badges" />
    <meta property="twitter:title" content="Blockaburra - Badges" />
    <meta
        name="description"
        content="Every Blockaburra profile badge explained: what it means and how it is earned or awarded."
    />
    <meta
        property="twitter:description"
        content="Every Blockaburra profile badge explained: what it means and how it is earned or awarded."
    />
    <meta property="og:url" content="/badges" />
    <meta property="twitter:url" content="/badges" />
</svelte:head>

<NavigationBar />

<div class="main">
    <NavigationMargin />

    <div class="section-info">
        <h1>Badges</h1>
    </div>

    <main>
        <p>
            Badges appear on user profiles to recognise roles, contributions,
            achievements and events. Here is every badge, what it means, and
            how it is earned or awarded. Badges marked
            <strong>Legacy</strong> are historical badges from the PenguinMod
            days — they are no longer earnable, but the people who earned them
            keep them.
        </p>

        <label class="badge-search">
            <span>Search badges</span>
            <input
                type="search"
                bind:value={search}
                placeholder="e.g. featured, translator, PenguinJam…"
                aria-label="Search badges"
            />
        </label>

        {#if grouped.length === 0}
            <p>No badges match “{search}”.</p>
        {/if}

        {#each grouped as group}
            <h2>{group.category}</h2>
            <div class="badge-grid">
                {#each group.badges as badge}
                    <article
                        class="badge-card"
                        id={`badge-${badge.id}`}
                        title={`${badgeName(badge)} — ${badge.description}`}
                    >
                        <img
                            src={`/badges/${badge.image}.png`}
                            alt={`${badgeName(badge)} badge`}
                            width="48"
                            height="48"
                        />
                        <h3>{badgeName(badge)}</h3>
                        {#if badge.legacy}
                            <span class="legacy-tag">Legacy · no longer earnable</span>
                        {/if}
                        <p>{badge.description}</p>
                        {#if badge.how}
                            <p class="how"><strong>How:</strong> {badge.how}</p>
                        {/if}
                    </article>
                {/each}
            </div>
        {/each}

        <div style="height: 32px;" />
    </main>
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
    }

    main {
        margin: 0 auto;
        width: min(1000px, calc(100% - 32px));
    }

    .section-info {
        background: linear-gradient(120deg, #0e7c86, #5d8a66);
        height: 12rem;
        color: white;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        margin: 0;
    }
    .section-info h1 {
        margin-block: 0;
        margin-left: 32px;
    }

    .badge-search {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin: 16px 0 8px;
        font-weight: bold;
    }
    .badge-search input {
        padding: 8px 10px;
        border: 1px solid rgba(0, 0, 0, 0.3);
        border-radius: 6px;
        font-size: 1rem;
        max-width: 420px;
    }

    .badge-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 12px;
        margin-bottom: 24px;
    }
    .badge-card {
        border: 1px solid rgba(0, 0, 0, 0.15);
        border-radius: 10px;
        padding: 14px;
        scroll-margin-top: 90px;
    }
    .badge-card:target {
        outline: 3px solid dodgerblue;
        outline-offset: 2px;
    }
    .badge-card img {
        width: 48px;
        height: 48px;
    }
    .badge-card h3 {
        margin: 6px 0 4px;
        font-size: 1rem;
    }
    .badge-card p {
        margin: 4px 0;
        font-size: 0.92rem;
        line-height: 1.4;
    }
    .badge-card .how {
        opacity: 0.85;
    }
    .legacy-tag {
        display: inline-block;
        padding: 1px 8px;
        border-radius: 999px;
        background: rgba(0, 0, 0, 0.12);
        font-size: 0.72rem;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 0.04em;
    }

    :global(body.dark-mode) {
        color: white;
    }
    :global(body.dark-mode) a {
        color: #0e7c86;
    }
    :global(body.dark-mode) .badge-card {
        border-color: rgba(255, 255, 255, 0.25);
    }
    :global(body.dark-mode) .legacy-tag {
        background: rgba(255, 255, 255, 0.18);
    }
    :global(body.dark-mode) .badge-search input {
        background: transparent;
        color: white;
        border-color: rgba(255, 255, 255, 0.35);
    }
</style>
