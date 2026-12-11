<script>
    import { onMount } from "svelte";
    import LINK from "../../resources/urls.js";
    let posts = null;
    onMount(async () => {
        try {
            const res = await fetch(`${LINK.basicApi}api/v1/content/news`);
            posts = (await res.json()).items || [];
        } catch { posts = []; }
    });
</script>

<svelte:head><title>Blockaburra - News</title></svelte:head>

<h1>Blockaburra News</h1>
{#if posts === null}
    <p>Loading news…</p>
{:else if posts.length === 0}
    <p>No news yet. Check back soon!</p>
{:else}
    {#each posts as post}
        <article>
            <h2><a href={`/devposts/${post.id}`}>{post.title}</a></h2>
            {#if post.body}<p style="white-space:pre-line">{post.body}</p>{/if}
            <p><small>by {post.authorName || post.author}</small></p>
        </article>
    {/each}
{/if}

<style>
    :global(body.dark-mode) { color: white; }
    article { border-bottom: 1px solid rgba(0,0,0,0.1); padding: 12px 0; }
</style>
