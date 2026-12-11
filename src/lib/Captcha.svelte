<script>
    import { onMount, createEventDispatcher } from "svelte";
    import { PUBLIC_CAPTCHA_ENABLED } from "$env/static/public";
    const dispatch = createEventDispatcher();
    let container;
    onMount(() => {
        if (String(PUBLIC_CAPTCHA_ENABLED) === "false") { dispatch("update", "captcha_disabled"); return; }
        const renderWidget = () => {
            const widgetId = window.turnstile.render(container, {
                sitekey: "0x4AAAAAAGqhcaAW7f3zam6v",
                callback: (token) => dispatch("update", token),
                "expired-callback": () => dispatch("update", false),
                "error-callback": () => { window.turnstile.reset(widgetId); dispatch("update", false); },
            });
        };
        if (window.turnstile) renderWidget(); else window.onTurnstileLoad = renderWidget;
    });
</script>
<svelte:head>
    {#if String(PUBLIC_CAPTCHA_ENABLED) !== "false"}
        <script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad" defer></script>
    {/if}
</svelte:head>
{#if String(PUBLIC_CAPTCHA_ENABLED) !== "false"}
    <div bind:this={container} />
{/if}
