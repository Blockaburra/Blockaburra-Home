<script>
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";
</script>
<svelte:head>
    <title>Blockaburra - Reset Password</title>
    <meta name="title" content="Blockaburra - Reset Password" />
    <meta property="og:title" content="Blockaburra - Reset Password" />
    <meta property="twitter:title" content="Blockaburra - Reset Password" />
    <meta name="description" content="Resetting a Blockaburra password." />
    <meta property="twitter:description" content="Resetting a Blockaburra password." />
    <meta property="og:image" content="https://blockaburra.pages.dev/blockaburra-logo.svg" />
</svelte:head>
<NavigationBar />
<div class="main"><NavigationMargin /><main>
<img src="/blockaburra-logo.svg" alt="Blockaburra" width="96" height="96" />
<h1 style="margin-block:4px">Blockaburra</h1>

<p>Password-reset links by email are not available on Blockaburra.</p>
<p>Signed in? <a href="/changepassword">Change your password</a> instead. Signed up with GitHub or Google? Use that button on the <a href="/signin">sign in</a> page.</p>
<p>Locked out? See <a href="/forgotpassword">forgot password</a> for what to do next.</p>

</main></div>
<style>
    * { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; }
    .main { position:absolute; left:0; top:0; width:100%; min-width:1000px; margin-top:48px; }
    main { margin:0 calc(35% - 33px); padding:32px; width:30%; display:flex; flex-direction:column; align-items:center; text-align:center; border:1px solid rgba(0,0,0,.2); border-radius:8px; background:white; font-size:15px; }
    :global(body.dark-mode) main { background:#111; color:white; }
</style>
