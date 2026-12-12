<script>
    // A single profile badge: icon with its name labelled underneath, a
    // tooltip/description explaining what it means, and a link through to
    // the full badge catalogue at /badges.
    // Badge data comes from the shared catalogue in resources/badges.js.
    // Size is driven by CSS variables (--badge-cell/--badge-icon/--badge-font)
    // so a profile with many badges can shrink every badge and still show
    // them all; defaults match the original fixed size.
    // The meaning tooltip is position:fixed and placed from the badge's
    // viewport rectangle on hover/focus, clamped inside the viewport, so it
    // can never be clipped by an overflow/scrolling ancestor.
    import ProfileBadges, { badgeInfo } from "../resources/badges.js";
    // translations
    import TranslationHandler from "../resources/translations.js";

    export let badge = "test";
    export let currentLang = "en";
    export let showLabel = true;

    $: info = badgeInfo(badge);
    $: name = info
        ? TranslationHandler.text(`profile.badge.${badge}`, currentLang) ||
          TranslationHandler.text(`profile.badge.${badge}`, "en") ||
          info.name
        : "";
    $: ariaLabel = info ? `${name}. ${info.description} See all badges.` : "";

    let tipVisible = false;
    let tipStyle = "";
    function showTip(event) {
        const el = event.currentTarget;
        if (!el || typeof window === "undefined") return;
        const rect = el.getBoundingClientRect();
        const width = Math.min(220, window.innerWidth - 16);
        const left = Math.max(
            8,
            Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - 8),
        );
        // Below the badge normally; flip above when near the bottom edge.
        const below = rect.bottom + 6;
        const top = below + 150 > window.innerHeight ? Math.max(8, rect.top - 156) : below;
        tipStyle = `left:${left}px;top:${top}px;width:${width}px;`;
        tipVisible = true;
    }
    function hideTip() {
        tipVisible = false;
    }
</script>

{#if info}
<a
    class="badge"
    href={`/badges#badge-${badge}`}
    aria-label={ariaLabel}
    on:mouseenter={showTip}
    on:mouseleave={hideTip}
    on:focus={showTip}
    on:blur={hideTip}
>
    <img src={`/badges/${ProfileBadges[badge] || info.image}.png`} alt="" />
    {#if showLabel}
        <span class="badge-label">{name}</span>
    {/if}
    <span
        class="badge-info"
        class:badge-info-visible={tipVisible}
        style={tipStyle}
        aria-hidden="true"
    >
        <strong>{name}</strong>
        <span>{info.description}</span>
        {#if info.how}
            <span class="badge-how">{info.how}</span>
        {/if}
    </span>
</a>
{/if}

<style>
    .badge {
        position: relative;
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        margin: 2px 3px 6px;
        padding: 2px;
        width: var(--badge-cell, 76px);
        box-sizing: border-box;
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
        width: var(--badge-icon, 32px);
        height: var(--badge-icon, 32px);
        object-fit: contain;
    }
    .badge-label {
        margin-top: 2px;
        font-size: var(--badge-font, 10px);
        line-height: 1.15;
        text-align: center;
        overflow-wrap: break-word;
        max-width: 100%;
    }

    .badge-info {
        position: fixed;
        left: 8px;
        top: 8px;
        width: 220px;
        box-sizing: border-box;
        padding: 8px 12px;
        border: solid 1px rgba(255, 255, 255, 0.3);
        border-radius: 8px;
        background: rgba(0, 0, 0, 0.92);
        color: white;
        font-size: 12px;
        line-height: 1.35;
        text-align: left;
        display: none;
        flex-direction: column;
        gap: 4px;
        z-index: 100000;
        pointer-events: none;
    }
    .badge-info-visible {
        display: flex;
    }
    .badge-how {
        opacity: 0.85;
    }
</style>
