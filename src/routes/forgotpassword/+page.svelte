<script>
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";
</script>
<svelte:head>
    <title>Blockaburra - Forgot Password</title>
    <meta name="title" content="Blockaburra - Forgot Password" />
    <meta property="og:title" content="Blockaburra - Forgot Password" />
    <meta property="twitter:title" content="Blockaburra - Forgot Password" />
    <meta name="description" content="Forgot your Blockaburra password? Here is what to do." />
    <meta property="twitter:description" content="Forgot your Blockaburra password? Here is what to do." />
    <meta property="og:image" content="https://blockaburra.pages.dev/blockaburra-logo.svg" />
</svelte:head>
<NavigationBar />
<div class="main"><NavigationMargin /><main>
<img src="/blockaburra-logo.svg" alt="Blockaburra" width="96" height="96" />
<h1 style="margin-block:4px">Blockaburra</h1>

<p>Blockaburra does not send password-reset email, and there is no email verification.</p>
<p>If you are still signed in, you can change your password in <a href="/settings">Settings</a> or on the <a href="/changepassword">change password</a> page.</p>
<p>If you signed up with GitHub or Google, use that button on the <a href="/signin">sign in</a> page instead.</p>
<p>Locked out completely? Contact the site admin via <a href="https://github.com/Blockaburra/Blockaburra-Home/issues">GitHub issues</a> with your username. Do not post your password.</p>

</main></div>
<style>
    * { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; }
    .main { position:absolute; left:0; top:0; width:100%; min-width:1000px; margin-top:48px; }
    main { margin:0 calc(35% - 33px); padding:32px; width:30%; display:flex; flex-direction:column; align-items:center; text-align:center; border:1px solid rgba(0,0,0,.2); border-radius:8px; background:white; font-size:15px; }
    :global(body.dark-mode) main { background:#111; color:white; }
</style>
