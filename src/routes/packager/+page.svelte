<script>
    import { onMount } from "svelte";
    import { PUBLIC_STUDIO_URL } from "$env/static/public";
    onMount(() => {
        window.location.href =
            `${PUBLIC_STUDIO_URL}/PenguinMod-Packager`;
    });
</script>

<svelte:head>
    <title>Blockaburra Packager - Redirecting</title>
    <meta name="title" content="Blockaburra Packager" />
    <meta property="og:title" content="Blockaburra Packager" />
    <meta property="twitter:title" content="Blockaburra Packager">
    <meta name="description" content="Package your Blockaburra project into a standalone file.">
    <meta property="twitter:description" content="Package your Blockaburra project into a standalone file.">
    <meta property="og:url" content="https://blockaburra.pages.dev/packager">
    <meta property="twitter:url" content="https://blockaburra.pages.dev/packager">
</svelte:head>
<div>
    If you are not redirected automatically,
    <a href="{PUBLIC_STUDIO_URL}/PenguinMod-Packager">click here</a>
</div>

<style>
    * {
        font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
        color: white;
    }

    a {
        margin-left: 4px;
    }

    div {
        background: #0e7c86;
        display: flex;
        align-items: center;
        height: 100%;
        width: 100%;
        position: absolute;
        left: 0px;
        top: 0px;
        overflow: hidden;
        justify-content: center;
    }
</style>
