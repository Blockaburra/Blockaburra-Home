<script>
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";
</script>
<svelte:head>
    <title>Blockaburra - Support</title>
    <meta name="title" content="Blockaburra - Support" />
    <meta property="og:title" content="Blockaburra - Support" />
    <meta property="twitter:title" content="Blockaburra - Support" />
    <meta name="description" content="Support Blockaburra, a free open-source Aussie block-coding community." />
    <meta property="twitter:description" content="Support Blockaburra, a free open-source Aussie block-coding community." />
    <meta property="og:image" content="https://blockaburra.pages.dev/blockaburra-logo.svg" />
</svelte:head>
<NavigationBar />
<div class="main"><NavigationMargin /><main>
<img src="/blockaburra-logo.svg" alt="Blockaburra" width="96" height="96" />
<h1 style="margin-block:4px">Blockaburra</h1>

<p>Blockaburra is free to use and runs on free tiers (Cloudflare Pages/Workers/D1 and Backblaze B2). We do not accept donations at the moment, and there is no paid tier.</p>
<p>The best support is making and sharing projects, reporting bugs, and helping other coders.</p>
<p><a href="https://github.com/Blockaburra">Blockaburra on GitHub</a> · <a href="https://github.com/Blockaburra/Blockaburra-Home/issues">Report a bug</a></p>
<p>Blockaburra is an open-source fork of PenguinMod. It is not affiliated with PenguinMod, Scratch, TurboWarp, the Scratch Team, or the Scratch Foundation. If you would like to support those upstream projects, donate to them directly via their own sites.</p>

</main></div>
<style>
    * { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; }
    .main { position:absolute; left:0; top:0; width:100%; min-width:1000px; margin-top:48px; }
    main { margin:0 calc(35% - 33px); padding:32px; width:30%; display:flex; flex-direction:column; align-items:center; text-align:center; border:1px solid rgba(0,0,0,.2); border-radius:8px; background:white; font-size:15px; }
    :global(body.dark-mode) main { background:#111; color:white; }
</style>
