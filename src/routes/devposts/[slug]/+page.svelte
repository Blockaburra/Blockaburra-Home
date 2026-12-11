<script>
    /** @type {import('./$types').PageData} */
    export let data;
    import { onMount } from "svelte";
    import LINK from "../../../resources/urls.js";
    let post = null;
    let loaded = false;
    onMount(async () => {
        try {
            const res = await fetch(`${LINK.basicApi}api/v1/content/news`);
            const items = (await res.json()).items || [];
            post = items.find((i) => String(i.id) === String(data.slug)) || null;
        } catch { post = null; }
        loaded = true;
    });
</script>

<svelte:head><title>Blockaburra - News</title></svelte:head>

<div class="container">
    {#if !loaded}
        <p>Loading…</p>
    {:else if post}
        <h1>{post.title}</h1>
        {#if post.image}<img src={post.image} alt={post.title} class="event-banner" />{/if}
        {#if post.body}<p style="white-space:pre-line">{post.body}</p>{/if}
        <p><small>by {post.authorName || post.author}</small></p>
        {#if post.link}<p><a href={post.link}>Read more</a></p>{/if}
    {:else}
        <h1>News post not found</h1>
        <p><a href="/devposts">Back to Blockaburra News</a></p>
    {/if}
</div>

<style>
    .container { margin: 0 auto; width: min(90%, 760px); }
    .event-banner { width: 100%; max-height: 320px; object-fit: cover; margin: 8px 0; border-radius: 8px; }
    :global(body.dark-mode) { color: white; }
</style>
