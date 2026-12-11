<script>
    // A single profile badge: icon with its name labelled underneath, a
    // tooltip/description explaining what it means, and a link through to
    // the full badge catalogue at /badges.
    // Badge data comes from the shared catalogue in resources/badges.js.
    import ProfileBadges, { badgeInfo } from "../resources/badges.js";
    // translations
    import TranslationHandler from "../resources/translations.js";

    export let badge = "test";
    export let currentLang = "en";
    export let showLabel = true;

    $: info = badgeInfo(badge);
    $: name =
        TranslationHandler.text(`profile.badge.${badge}`, currentLang) ||
        TranslationHandler.text(`profile.badge.${badge}`, "en") ||
        info.name;
    $: tooltip = info.description ? `${name} — ${info.description}` : name;
    $: ariaLabel = info.legacy
        ? `${name} (legacy badge). ${info.description} See all badges.`
        : `${name}. ${info.description} See all badges.`;
</script>

<a
    class="badge"
    href={`/badges#badge-${badge}`}
    title={tooltip}
    aria-label={ariaLabel}
>
    <img src={`/badges/${ProfileBadges[badge] || info.image}.png`} alt="" />
    {#if showLabel}
        <span class="badge-label">{name}</span>
    {/if}
    <span class="badge-info" aria-hidden="true">
        <strong>{name}</strong>
        {#if info.legacy}
            <span class="badge-legacy">Legacy badge</span>
        {/if}
        <span>{info.description}</span>
        {#if info.how}
            <span class="badge-how">{info.how}</span>
        {/if}
    </span>
</a>

<style>
    .badge {
        position: relative;
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        margin: 2px 4px 6px;
        padding: 2px;
        width: 76px;
        background: transparent;
        color: inherit;
        text-decoration: none;
        cursor: pointer;
        border-radius: 6px;
    }
    .badge:focus-visible {
        outline: 2px solid dodgerblue;
        outline-offset: 2px;
    }
    .badge img {
        margin: 0;
        border: 0;
        padding: 0;
        width: 32px;
        height: 32px;
    }
    .badge-label {
        margin-top: 2px;
        font-size: 10px;
        line-height: 1.15;
        text-align: center;
        overflow-wrap: break-word;
        max-width: 76px;
    }

    .badge-info {
        position: absolute;
        top: calc(100% + 4px);
        left: 50%;
        transform: translateX(-50%);
        width: 180px;
        padding: 8px 12px;
        border: solid 1px rgba(255, 255, 255, 0.3);
        border-radius: 8px;
        background: rgba(0, 0, 0, 0.85);
        color: white;
        font-size: 12px;
        line-height: 1.35;
        text-align: left;
        display: none;
        flex-direction: column;
        gap: 4px;
        z-index: 5000;
        pointer-events: none;
    }
    .badge:hover .badge-info,
    .badge:focus-visible .badge-info {
        display: flex;
    }
    .badge-legacy {
        align-self: flex-start;
        padding: 0 6px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.2);
        font-size: 10px;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 0.04em;
    }
    .badge-how {
        opacity: 0.85;
    }
</style>
