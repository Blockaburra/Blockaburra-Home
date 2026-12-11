/** @type {import('./$types').PageLoad} */
export function load({ params }) {
    return {
        slug: params.slug
    };
}

// News posts live in the API (edited in /panel), so the crawler cannot
// discover them. Prerender the launch post shell; other ids are served
// by the static fallback and load their post from the API.
export function entries() {
    return [{ slug: "3" }];
}
