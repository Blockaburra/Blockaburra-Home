// Single shared badge catalogue for Blockaburra.
//
// This is the one source of truth used by profile badges, the admin panel
// badge picker, and the public /badges catalogue page, so the three can
// never drift apart. To add a badge: add one entry here (plus its image in
// static/badges/<image>.png and, ideally, a `profile.badge.<id>` string in
// the translation files). The badge id is what the API stores in
// users.badges_json; awarding/removing badges stays admin/mod-only on the
// server (POST /api/v1/users/setBadges), this file is display data only.
//
// Fields:
//   id          badge id stored by the API
//   image       file name (without .png) under static/badges/
//   name        English display name (a localized `profile.badge.<id>`
//               translation, when one exists, is preferred in the UI)
//   category    grouping shown on /badges
//   description what the badge means
//   how         how it is earned or awarded, when known
//   legacy      true for historical badges that are no longer earnable

export const BADGE_CATEGORIES = [
    "Team & roles",
    "Official & verified",
    "Community & contributions",
    "Achievements",
    "Events",
    "Legacy PenguinMod events",
];

const LEGACY_HOW =
    "Legacy badge from the PenguinMod days. It is no longer earnable on Blockaburra; it is kept so the people who earned it keep their history.";

export const BADGE_CATALOGUE = [
    // Team & roles
    {
        id: "owner",
        image: "owner",
        name: "Blockaburra CEO",
        category: "Team & roles",
        description: "The person who runs Blockaburra.",
        how: "Only held by the site owner. Not earnable.",
    },
    {
        id: "dev",
        image: "developer",
        name: "Website Developer",
        category: "Team & roles",
        description: "Builds and maintains the Blockaburra website and editor.",
        how: "A team role, appointed by the Blockaburra team.",
    },
    {
        id: "contributor",
        image: "contributor",
        name: "Contributed to Blockaburra's code",
        category: "Team & roles",
        description: "Has contributed code to Blockaburra's open-source projects.",
        how: "Awarded by the team for accepted code contributions.",
    },
    {
        id: "admin",
        image: "admin",
        name: "Administrator",
        category: "Team & roles",
        description: "Helps run Blockaburra and keeps the community safe.",
        how: "A team role, appointed by the Blockaburra team.",
    },

    // Official & verified
    {
        id: "verifiedofficial",
        image: "verifiedofficial",
        name: "Official Blockaburra Account",
        category: "Official & verified",
        description: "An official Blockaburra account, run by the team.",
        how: "Only given to official Blockaburra accounts.",
    },
    {
        id: "verified",
        image: "verified",
        name: "Verified",
        category: "Official & verified",
        description: "The team has confirmed this account is who it says it is.",
        how: "Awarded by the Blockaburra team once an account's identity is confirmed.",
    },
    {
        id: "partner",
        image: "partner",
        name: "Blockaburra Partner",
        category: "Official & verified",
        description: "A person or group that partners with Blockaburra.",
        how: "Awarded by the team to Blockaburra partners.",
    },

    // Legacy PenguinMod events (historical, no longer earnable)
    {
        id: "penguinmodanniversary4",
        image: "penguinmodanniversary4",
        name: "PenguinMod's Fourth Anniversary: Event Participant",
        category: "Legacy PenguinMod events",
        description: "Took part in PenguinMod's fourth anniversary event.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "penguinmodanniversary3",
        image: "penguinmodanniversary3",
        name: "PenguinMod's Third Anniversary: Event Participant",
        category: "Legacy PenguinMod events",
        description: "Took part in PenguinMod's third anniversary event.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "penguinmodanniversary3qualifiers",
        image: "penguinmodanniversary3qualifiers",
        name: "PenguinMod's Third Anniversary: Event Qualifier",
        category: "Legacy PenguinMod events",
        description: "Qualified in PenguinMod's third anniversary event.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "penguinmodanniversary3winners",
        image: "penguinmodanniversary3winners",
        name: "PenguinMod's Third Anniversary: Event Winner",
        category: "Legacy PenguinMod events",
        description: "Won PenguinMod's third anniversary event.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "penguinjamsupersuperhero",
        image: "superhero",
        name: "PenguinJam Super: Superhero",
        category: "Legacy PenguinMod events",
        description: "Took part in the PenguinJam Super event on the Superhero side.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "penguinjamsupersupervillain",
        image: "supervillain",
        name: "PenguinJam Super: Supervillain",
        category: "Legacy PenguinMod events",
        description: "Took part in the PenguinJam Super event on the Supervillain side.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "studiojam",
        image: "studiopenguinjamwinner",
        name: "Part of a Studio with a Top 3 PenguinJam project",
        category: "Legacy PenguinMod events",
        description: "Was in a studio whose project placed in the top 3 of a PenguinJam.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "penguinjamplatinum",
        image: "penguinjamplatinum",
        name: "PenguinJam Platinum: Got Top 3 in 3 PenguinJams",
        category: "Legacy PenguinMod events",
        description: "Placed in the top 3 in three different PenguinJams.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "penguinjamobsidian",
        image: "penguinjamobsidian",
        name: "PenguinJam Obsidian: Got Top 3 in 2 PenguinJams",
        category: "Legacy PenguinMod events",
        description: "Placed in the top 3 in two different PenguinJams.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "penguinjamgold",
        image: "penguinjamgold",
        name: "PenguinJam Gold: Created a 1st place PenguinJam project",
        category: "Legacy PenguinMod events",
        description: "Created a project that won 1st place in a PenguinJam.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "penguinjamsilver",
        image: "penguinjamsilver",
        name: "PenguinJam Silver: Created a 2nd place PenguinJam project",
        category: "Legacy PenguinMod events",
        description: "Created a project that won 2nd place in a PenguinJam.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "penguinjambronze",
        image: "penguinjambronze",
        name: "PenguinJam Bronze: Created a 3rd place PenguinJam project",
        category: "Legacy PenguinMod events",
        description: "Created a project that won 3rd place in a PenguinJam.",
        how: LEGACY_HOW,
        legacy: true,
    },
    {
        id: "birthday",
        image: "birthday",
        name: "Celebrated PenguinMod's 1st Birthday",
        category: "Legacy PenguinMod events",
        description: "Was there for PenguinMod's first birthday celebration.",
        how: LEGACY_HOW,
        legacy: true,
    },

    // Events
    {
        id: "event",
        image: "eventwinner",
        name: "Event Winner",
        category: "Events",
        description: "Won a Blockaburra community event.",
        how: "Awarded by the event organisers to event winners.",
    },
    {
        id: "participant",
        image: "participant",
        name: "Event Participant",
        category: "Events",
        description: "Took part in a Blockaburra community event.",
        how: "Awarded by the event organisers to people who took part.",
    },

    // Community & contributions
    {
        id: "donator",
        image: "donator",
        name: "Supporter",
        category: "Community & contributions",
        description: "Has supported Blockaburra, helping keep it free for everyone.",
        how: "Awarded by the team to people who support Blockaburra.",
    },
    {
        id: "translator",
        image: "translator",
        name: "Helped with Translation",
        category: "Community & contributions",
        description: "Helped translate Blockaburra into another language.",
        how: "Awarded by the team for helping with translations.",
    },
    {
        id: "extensions",
        image: "extension_developer",
        name: "Created an Extension",
        category: "Community & contributions",
        description: "Created an extension for the Blockaburra editor.",
        how: "Awarded by the team to extension creators.",
    },
    {
        id: "bugreport",
        image: "vulnerability_report",
        name: "Reported a Vulnerability",
        category: "Community & contributions",
        description: "Responsibly reported a security vulnerability, helping keep Blockaburra safe.",
        how: "Awarded by the team for a responsible vulnerability report.",
    },
    {
        id: "betatesterbugreporter",
        image: "bugreportbeta",
        name: "Reported bugs in Blockaburra's new servers Beta Testing",
        category: "Community & contributions",
        description: "Reported bugs while Blockaburra's new servers were being beta tested.",
        how: "Historical badge, awarded during the new-servers beta testing period.",
        legacy: true,
    },

    // Achievements
    {
        id: "modfrontpaged",
        image: "modfrontpaged",
        name: "Featured by a Moderator",
        category: "Achievements",
        description: "A moderator picked one of their projects to feature.",
        how: "Earned when a moderator features one of your projects.",
    },
    {
        id: "multifeature",
        image: "multifeature",
        name: "Multiple Featured Projects",
        category: "Achievements",
        description: "More than one of their projects has been featured.",
        how: "Earned by having multiple projects featured.",
    },
    {
        id: "studiofeatured",
        image: "featured_studio_creator",
        name: "Part of a Studio with a Featured Project",
        category: "Achievements",
        description: "Is part of a studio that has a featured project.",
        how: "Earned by being in a studio with a featured project.",
    },
    {
        id: "featured",
        image: "featured_creator",
        name: "Featured Creator",
        category: "Achievements",
        description: "One of their projects has been featured on Blockaburra.",
        how: "Earned by having a project featured.",
    },
    {
        id: "studio",
        image: "large_studio",
        name: "20+ Members in their studio",
        category: "Achievements",
        description: "Runs a studio with 20 or more members.",
        how: "Earned by reaching 20+ members in a studio you run.",
    },
    {
        id: "votes",
        image: "votes_many",
        name: "50+ Votes on their projects",
        category: "Achievements",
        description: "Their projects have received 50 or more votes in total.",
        how: "Earned by reaching 50+ votes across your projects.",
    },
    {
        id: "likes",
        image: "likes_many",
        name: "50+ Likes on their projects",
        category: "Achievements",
        description: "Their projects have received 50 or more likes in total.",
        how: "Earned by reaching 50+ likes across your projects.",
    },
    {
        id: "followers",
        image: "followers_many",
        name: "50+ Followers",
        category: "Achievements",
        description: "Has 50 or more followers on Blockaburra.",
        how: "Earned by reaching 50+ followers.",
    },
];

// Lookup by badge id. Unknown ids (e.g. very old badges no longer in the
// catalogue) get a safe fallback so the UI can still label them honestly.
export const BADGE_INFO = Object.fromEntries(
    BADGE_CATALOGUE.map((badge) => [badge.id, badge]),
);

export function badgeInfo(id) {
    return (
        BADGE_INFO[id] || {
            id,
            image: id,
            name: "Unknown Badge",
            category: "Other",
            description: "This badge is not in the current Blockaburra badge catalogue.",
            how: "",
            legacy: false,
        }
    );
}

// Backwards-compatible default export: badge id -> image file name.
// Derived from the catalogue above so it can never drift from it.
const ProfileBadges = Object.fromEntries(
    BADGE_CATALOGUE.map((badge) => [badge.id, badge.image]),
);

export default ProfileBadges;
