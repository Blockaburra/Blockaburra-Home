<script>
    import { onMount } from "svelte";
    onMount(() => {
        window.location.pathname = "/panel";
    });
</script>

<svelte:head>
    <title>Redirecting</title>
    <meta name="title" content="Blockaburra - Home" />
    <meta property="og:title" content="Blockaburra - Home" />
    <meta property="twitter:title" content="Blockaburra - Home">
    <meta name="description" content="The area where featured projects and community stuff & info is shown.">
    <meta property="twitter:description" content="The area where featured projects and community stuff & info is shown.">
    <meta property="og:url" content="https://blockaburra.pages.dev/">
    <meta property="twitter:url" content="https://blockaburra.pages.dev/">
</svelte:head>
<div>
    If you are not redirected automatically,
    <a href="/panel">click here</a>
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
        background: #009ccc;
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
