import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Blockaburra is a fork: some historical content (old event/devpost
// markdown, locale strings) still contains links to the original site.
// Rewrite those hosts to Blockaburra equivalents at build time so no
// shipped bundle ever sends users (or their browsers) to penguinmod.com.
// Upstream credit text ("fork of PenguinMod", non-affiliation) is kept.
const REPLACEMENTS = [
	['https://projects.penguinmod.com/api/v1', 'https://blockaburra-api.blockaburra.workers.dev/api/v1'],
	['https://projects.penguinmod.com', 'https://blockaburra.pages.dev'],
	['https://studio.penguinmod.com/PenguinMod-Packager', 'https://blockaburra.pages.dev/packager'],
	['https://studio.penguinmod.com/#', 'https://blockaburra.pages.dev/project?id='],
	['https://studio.penguinmod.com', 'https://blockaburra.pages.dev/projects/editor'],
	['https://extensions.penguinmod.com', 'https://blockaburra.pages.dev/ext-proxy/extensions'],
	['https://library.penguinmod.com', 'https://blockaburra.pages.dev/ext-proxy/library'],
	['https://storage-ext.penguinmod.com', 'https://blockaburra.pages.dev/ext-proxy/storage-ext'],
	['https://docs.penguinmod.com', 'https://blockaburra.pages.dev/ext-proxy/docs'],
	['https://status.penguinmod.com', 'https://blockaburra.pages.dev/support'],
	['https://penguinmod.com/embed/vote', 'https://blockaburra.pages.dev/embed/vote'],
	['https://penguinmod.com/badges/', 'https://blockaburra.pages.dev/badges/'],
	['https://penguinmod.com/donate', 'https://blockaburra.pages.dev/support'],
	['https://penguinmod.com', 'https://blockaburra.pages.dev'],
	['http://penguinmod.com', 'https://blockaburra.pages.dev'],
	['dev-studio.penguinmod.com', 'blockaburra.pages.dev'],
	['dev.penguinmod.com', 'blockaburra.pages.dev'],
	['penguinmod.com', 'blockaburra.pages.dev'],
];

function blockaburraUrls() {
	return {
		name: 'blockaburra-urls',
		generateBundle(_options, bundle) {
			for (const item of Object.values(bundle)) {
				if (item.type !== 'chunk' || typeof item.code !== 'string') continue;
				let code = item.code;
				for (const [from, to] of REPLACEMENTS) code = code.split(from).join(to);
				item.code = code;
			}
		},
	};
}

export default defineConfig({
	plugins: [blockaburraUrls(), sveltekit()]
});
