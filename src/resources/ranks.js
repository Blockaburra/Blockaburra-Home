// Blockaburra ranks (renamed from the old penguin ranks 2026-12-12).
//
// A rank is what a person is called on their profile and in the panel, and
// what they can do:
//   new    "New Chick"       brand-new member (users.rank_level = 0)
//   member "Kookaburra"      full member (users.rank_level = 1)
//   mod    "Guard Kookaburra" moderator (users.is_mod)
//   admin  "King Kookaburra" administrator / site owner (users.is_admin)
// Mod/admin override the member level. Permission logic is unchanged: ranks
// map onto the existing role fields, and per-user permission overrides in
// the Control Centre still apply on top. Each rank also has a plain-English
// sublabel shown under the rank name: New Chick=Limited user,
// Kookaburra=Regular user, Guard Kookaburra=Moderator,
// King Kookaburra=Administrator. The API returns rankId/rankName/
// rankSublabel/rankMeaning using the same definitions; keep the two in sync.

export const RANKS = [
    {
        id: "new",
        name: "New Chick",
        sublabel: "Limited user",
        role: "user",
        meaning:
            "A brand-new Blockaburra member. They can make and share projects, comment and join in, but some things (like uploading projects with custom extensions) unlock after they rank up to Kookaburra.",
    },
    {
        id: "member",
        name: "Kookaburra",
        sublabel: "Regular user",
        role: "user",
        meaning:
            "A full Blockaburra member. They can make and share projects (including ones with custom extensions), comment, follow people and join communities. No moderation powers.",
    },
    {
        id: "mod",
        name: "Guard Kookaburra",
        sublabel: "Moderator",
        role: "mod",
        meaning:
            "A moderator. As well as everything a Kookaburra can do, they help keep Blockaburra safe: they get the moderation permission set (view/edit/ban users, manage badges, feature and delete projects, delete comments, manage content and communities, reports, error and audit logs) unless an admin changes their individual permissions.",
    },
    {
        id: "admin",
        name: "King Kookaburra",
        sublabel: "Administrator",
        role: "admin",
        meaning:
            "An administrator (the site owner is a King Kookaburra too). They can do everything a Guard Kookaburra can, plus every other permission: change ranks/roles, manage individual permissions, delete users, reset passwords, change site settings and export site data.",
    },
];

export const RANK_INFO = Object.fromEntries(RANKS.map((r) => [r.id, r]));

// Work out someone's rank from API/profile fields. Accepts any of:
// { rankId }, { admin/isAdmin, approver/isMod, rank }, { role, rankLevel }.
export function rankOfUser(u) {
    if (!u) return RANK_INFO.member;
    if (u.rankId && RANK_INFO[u.rankId]) return RANK_INFO[u.rankId];
    if (u.admin === true || u.isAdmin === true || u.role === "admin") return RANK_INFO.admin;
    if (u.approver === true || u.isMod === true || u.role === "mod") return RANK_INFO.mod;
    if (u.rank === 0 || u.rankLevel === 0) return RANK_INFO.new;
    return RANK_INFO.member;
}
