<script>
    import { onMount } from "svelte";

    import { PUBLIC_API_URL, PUBLIC_STUDIO_URL } from "$env/static/public";
    
    // Components
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";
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
        <title>Blockaburra - Terms of Service</title>
        <meta name="title" content="Blockaburra - Terms of Service" />
        <meta property="og:title" content="Blockaburra - Terms of Service" />
        <meta property="twitter:title" content="Blockaburra - Terms of Service">
        <meta name="description" content="Terms you must follow if you would like to use Blockaburra.">
        <meta property="twitter:description" content="Terms you must follow if you would like to use Blockaburra.">
        <meta property="og:url" content="/terms">
        <meta property="twitter:url" content="/terms">
    </svelte:head>
    
    <NavigationBar />
    
    <div class="main">
        <NavigationMargin />
    
        <div class="section-info">
            <h1>Terms of Service</h1>
        </div>
    
        <main>
<p><i>Updated 11 December 2026</i></p>
<p>Blockaburra is a free, open-source, Aussie-flavoured block-coding community at
<a href="https://blockaburra.pages.dev">blockaburra.pages.dev</a>, with its editor at
<a href="/projects/editor">blockaburra.pages.dev/projects/editor</a>. It is run as a hobby/community
project, not by a company. By using Blockaburra you agree to these terms; if you do
not agree, please do not use the site.</p>
<h2>Accounts</h2>
<p>You can sign up with a username and password, or sign in with GitHub or Google.
Scratch sign-in is not available. There is no email verification and no
password-reset email, so keep your password somewhere safe; if you are signed in
you can change it from Settings. Keep your account secure — you are responsible
for activity under it. The username "admin" is reserved.</p>
<h2>Your projects and content</h2>
<p>You keep ownership of projects, comments, profile text and other content you
post. By posting public content you give Blockaburra permission to store and
display it so the site can work (for example, showing your project, thumbnail
and username to visitors, and letting others remix public projects). Only upload
content you have the rights to use. Project uploads are capped at 5 MB.</p>
<p>Private projects are only visible to you and site admins. Public projects can
be viewed, downloaded and remixed by others, with credit to the original author.</p>
<h2>Community rules</h2>
<ul>
<li>Be kind. No harassment, hate, impersonation, spam or scams.</li>
<li>Keep it suitable for a general audience, including younger coders. No sexual,
violent or otherwise inappropriate content.</li>
<li>Do not post other people's personal information.</li>
<li>No illegal content or activity, and no copyrighted content you do not have
permission to use.</li>
<li>Do not abuse the service: no botting, mass reporting, ban evasion, exploiting
bugs to harm others, or hammering the API. Rate limits apply.</li>
</ul>
<p>See also the <a href="/guidelines/uploading">Uploading Guidelines</a>.</p>
<h2>Moderation</h2>
<p>Admins and moderators may remove or reject projects and comments, feature
projects, suspend or ban accounts, and delete accounts that break these terms.
You can report projects and users from their pages. Serious or illegal matters
may be passed to the relevant authorities.</p>
<h2>Deleting your account</h2>
<p>You can delete your own account from Settings (password confirmation required).
That deletes your account, projects and stored files, comments and sign-in links.
Admin accounts cannot delete themselves from Settings, to avoid accidents.</p>
<h2>No warranties</h2>
<p>Blockaburra is provided free, "as is", with no guarantee it will always be
available or that data will never be lost. Keep your own copies of projects you
care about (Download on a project page). To the extent allowed by law, the people
running Blockaburra are not liable for loss or damage from using the site.</p>
<h2>Changes and contact</h2>
<p>These terms may change; the date above will be updated. Continuing to use
Blockaburra means you accept the current terms. Questions or copyright concerns:
<a href="https://github.com/Blockaburra/Blockaburra-Home/issues">GitHub issues</a>.</p>
<p>Blockaburra is an open-source fork of PenguinMod; thanks to the PenguinMod team
for the original project. Blockaburra is not affiliated with PenguinMod, Scratch,
TurboWarp, the Scratch Team, or the Scratch Foundation.</p>
<p><a href="/privacy">Privacy Policy</a></p>
<div style="width: 100%; height: 32px;"></div>
</main>
    </div>
    
    <p style="font-size:0.7em;opacity:0.6;">Fine print: .bbc (Blockaburra Creation) project files use the same contents and format as .pmp project files; the file type has simply been renamed for Blockaburra. Existing .pmp files can still be opened in the editor.</p>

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
