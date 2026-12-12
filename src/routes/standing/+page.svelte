<script>
    import { page } from "$app/stores";
    import { onMount } from "svelte";
    import { browser } from "$app/environment";
    import { PUBLIC_API_URL, PUBLIC_STUDIO_URL } from "$env/static/public";

    import Authentication from "../../resources/authentication.js";
    import ProjectApi from "../../resources/projectapi.js";
    const ProjectClient = new ProjectApi();

    // Components
    import NavigationBar from "$lib/NavigationBar/NavigationBar.svelte";
    import NavigationMargin from "$lib/NavigationBar/NavMargin.svelte";
    import LoadingSpinner from "$lib/LoadingSpinner/Spinner.svelte";
    import AccountStatus from "$lib/AccountStatus/Standing.svelte";
    import Button from "$lib/Button/Button.svelte";
    // translations
    import LocalizedText from "$lib/LocalizedText/Node.svelte";
    import TranslationHandler from "../../resources/translations.js";
    import Language from "../../resources/language.js";

    let loggedIn = null;
    let loggedInUsername = null;
    let token = null;

    const displayAccountDeleted = browser
        ? $page.url.searchParams.get("deleted")
        : null;
    const deletedUsername = browser
        ? $page.url.searchParams.get("username")
        : null;
    let accountStanding = 1;

    let currentLang = "en";
    onMount(() => {
        Language.forceUpdate();
    });
    Language.onChange((lang) => {
        currentLang = lang;
    });

    function loggedInChange(username, privateCode, standing) {
        if (username) ProjectClient.setUsername(username);
        if (privateCode) ProjectClient.setToken(privateCode);
        loggedInUsername = username;
        accountStanding = standing;
    }
    onMount(async () => {
        const username = localStorage.getItem("username");
        token = localStorage.getItem("token");
        if (!token || !username) {
            loggedIn = false;
            return;
        }
        Authentication.usernameFromCode(username, token)
            .then(({ standing }) => {
                loggedIn = true;
                loggedInChange(username, token, standing);
            })
            .catch(() => {
                loggedIn = false;
            });
    });

    function askForLogin() {
        Authentication.authenticate(false);
    }

    Authentication.onLogout(() => {
        loggedIn = false;
    });
    Authentication.onAuthentication((username, privateCode) => {
        loggedIn = null;
        Authentication.usernameFromCode(username, privateCode)
            .then(({ standing }) => {
                loggedIn = true;
                loggedInChange(username, token, standing);
            })
            .catch(() => {
                loggedIn = false;
            });
    });

    const sendToHome = () => {
        location.href = location.origin;
    };
    const logoutUser = () => {
        // TODO: This probably fails for deleted accounts since their username & token is not valid.
        Authentication.logout().then(() => {
            sendToHome();
        });
    };
</script>

<svelte:head>
    <title>Blockaburra - Standing</title>
    <meta name="title" content="Blockaburra - Standing" />
    <meta property="og:title" content="Blockaburra - Standing" />
    <meta property="twitter:title" content="Blockaburra - Standing" />
    <meta name="description" content="See your account standing." />
    <meta property="twitter:description" content="See your account standing." />
    <meta property="og:url" content="https://blockaburra.pages.dev/standing" />
    <meta property="twitter:url" content="https://blockaburra.pages.dev/standing" />
</svelte:head>

<NavigationBar />

<div class="main">
    <NavigationMargin />

    <div class="cooler-box">
        {#if loggedIn === null}
            <LoadingSpinner />
        {:else if loggedIn === false && !displayAccountDeleted}
            <Button on:click={askForLogin}>
                <LocalizedText
                    text="Sign in"
                    key="navigation.login"
                    lang={currentLang}
                />
            </Button>
        {:else}
            <div class="box">
                {#if displayAccountDeleted}
                    <div class="center">
                        <h1>
                            <LocalizedText
                                text="Your account has been deleted."
                                key="account.settings.standing.descriptive.deleted"
                                lang={currentLang}
                            />
                        </h1>
                    </div>
                    <AccountStatus
                        username={deletedUsername}
                        image="/blockaburra-logo.svg"
                        showname={!!deletedUsername}
                        showpfp={true}
                        showdeleted={true}
                        status={4}
                        detail={2}
                    />
                {:else}
                    <AccountStatus
                        username={loggedInUsername}
                        image="{PUBLIC_API_URL}/api/v1/users/getpfp?username={loggedInUsername}"
                        showname={true}
                        status={accountStanding}
                        detail={4}
                    />
                    <p style="max-width:560px;margin:12px auto;line-height:1.5;">
                        Standing is about punishments, not your rank: Full Access
                        means no punishments and nothing restricted. Limited,
                        Temporarily Suspended and Suspended are moderator
                        restrictions. Questions or an appeal?
                        <a href="/messages?support=new">Message the Blockaburra team</a>.
                    </p>
                {/if}

                <div class="center" style="margin-top: 24px;">
                    {#if displayAccountDeleted}
                        <Button on:click={logoutUser}>
                            <LocalizedText
                                text="Logout"
                                key="navigation.logout"
                                lang={currentLang}
                            />
                        </Button>
                    {:else}
                        <Button on:click={sendToHome}>
                            <LocalizedText
                                text="Continue"
                                key="auth.continue"
                                lang={currentLang}
                            />
                        </Button>
                    {/if}
                </div>
            </div>
        {/if}
    </div>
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
    .cooler-box {
        margin-top: 32px;
        width: 100%;
    }
    .cooler-box,
    .center {
        display: flex;
        flex-direction: column;
        align-items: center;
    }
    .box {
        width: 40%;
    }
</style>
