<script>
import { onMount } from "svelte";

// Components
import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";

import { PUBLIC_API_URL, PUBLIC_STUDIO_URL } from "$env/static/public";
// translations
import LocalizedText from "$lib/LocalizedText/Node.svelte";
import Language from "../../resources/language.js";

// Static values
import LINK from "../../resources/urls.js";

let currentLang = "en";
onMount(() => {
    Language.forceUpdate();
});
Language.onChange((lang) => {
    currentLang = lang;
});
</script>

<svelte:head>
    <title>Blockaburra - Privacy Policy</title>
    <meta name="title" content="Blockaburra - Privacy Policy" />
    <meta property="og:title" content="Blockaburra - Privacy Policy" />
    <meta property="twitter:title" content="Blockaburra - Privacy Policy">
    <meta name="description" content="The status of your privacy while using Blockaburra.">
    <meta property="twitter:description" content="The status of your privacy while using Blockaburra.">
    <meta property="og:url" content="https://blockaburra.pages.dev/privacy">
    <meta property="twitter:url" content="https://blockaburra.pages.dev/privacy">
</svelte:head>

<NavigationBar />

<div class="main">
    <NavigationMargin />

    <div class="section-info">
        <h1>Privacy Policy</h1>
    </div>

    <main>
<p><i>Updated 11 December 2026</i></p>
<p>Blockaburra is a free, open-source Aussie block-coding community run as a
hobby/community project, not by a company. This page explains, in plain English,
what data the site stores and why. Contact:
<a href="https://github.com/Blockaburra/Blockaburra-Home/issues">GitHub issues</a>.</p>
<h2>What we store</h2>
<ul>
<li><b>Account:</b> username, email address (if you give one), a salted hash of
your password (never the password itself), profile bio and picture, badges,
follow/block lists, and account settings. Stored in Cloudflare D1.</li>
<li><b>Sign-in links:</b> if you sign in with GitHub or Google, we store that
provider's account ID linked to your Blockaburra account, plus the email they
share if any. Scratch sign-in is not available. There is no email verification
and we do not send password-reset email.</li>
<li><b>Projects:</b> project files, assets and thumbnails are stored in a private
Backblaze B2 bucket; titles, descriptions, remix links, likes, favourites and
view counts are metadata in D1. Public projects are visible to everyone;
private projects are only visible to you and site admins.</li>
<li><b>Community content:</b> comments, studio memberships, reports you make,
and moderation records (for example bans and report outcomes).</li>
<li><b>Sessions:</b> a hashed session token so you stay signed in. Your browser
also stores your token and preferences (like theme and language) in local
storage/cookies on your device.</li>
<li><b>Security and abuse protection:</b> Cloudflare Turnstile checks sign-up and
login forms. Rate limiting uses a hashed form of your IP address (not the raw
IP) with a counter. Server error logs keep the route, method and error message
for recent errors so admins can fix bugs.</li>
</ul>
<h2>What we do not do</h2>
<p>No ads, no selling data, and no third-party analytics trackers on the home
page. We do not ask for your real name, date of birth or country to use the site.</p>
<h2>Services we rely on</h2>
<ul>
<li><b>Cloudflare</b> hosts the home page, editor and API (Pages/Workers), stores
account and project metadata (D1), and provides Turnstile bot checks. Cloudflare
sees normal web request data such as IP addresses, as any host does.</li>
<li><b>Backblaze B2</b> stores project files, assets, thumbnails and profile
pictures in a private bucket; files are only served through the Blockaburra API
after it checks who may see them.</li>
<li><b>GitHub / Google</b> only if you choose those sign-in buttons; they handle
your password on their side and tell us who you are.</li>
<li>Some editor extensions (for example Translate or Text to Speech) may contact
Scratch/TurboWarp services when you use them in a project; that is up to the
project you run.</li>
</ul>
<h2>Your choices</h2>
<p>You can edit your profile, make your profile or projects private, change your
email or password, and delete your account from Settings. Deleting your account
removes your account, projects and stored files, comments and sign-in links.
Public content you posted may remain in other people's remixes. If you cannot
sign in and want data removed, contact us via GitHub issues.</p>
<h2>Children</h2>
<p>Blockaburra is a general-audience coding community. If you are under the age
where you can agree to these terms where you live, use the site with a parent or
guardian's permission, and do not post personal information.</p>
<h2>Changes</h2>
<p>If this policy changes, the date above will be updated.</p>
<p>Blockaburra is an open-source fork of PenguinMod; thanks to the PenguinMod team
for the original project. Blockaburra is not affiliated with PenguinMod, Scratch,
TurboWarp, the Scratch Team, or the Scratch Foundation.</p>
<p><a href="/terms">Terms of Service</a></p>
<div style="width: 100%; height: 32px;"></div>
</main>
</div>

<style>
    * {
        font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
    }

    .main {
        position: absolute;
        left: 0px;
        top: 0px;
        width: 100%;
        min-width: 1000px;
    }

    main {
        margin: 0 20%;
        width: 60%;
    }

    .section-info {
        background: linear-gradient(120deg, #0e7c86, #5d8a66);
        height: 12rem;
        color: white;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        margin: 0;
    }
    .section-info h1 {
        margin-block: 0;
        margin-left: 32px;
    }

    :global(body.dark-mode) a {
        color: #0e7c86;
    }
</style>
