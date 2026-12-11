import ProjectApi from "./projectapi"

import { PUBLIC_STUDIO_URL } from "$env/static/public";

export default {
    /**
     * Blockaburra's normal page
     */
    base: `${PUBLIC_STUDIO_URL}/`,

    /**
     * Blockaburra's editor page
     */
    editor: `${PUBLIC_STUDIO_URL}/editor.html`,

    /**
     * Blockaburra's credits page
     */
    credits: "/credits.html",
    
    /**
     * Blockaburra's contact page
     */
    contact: "https://github.com/Blockaburra/Blockaburra-Home/issues",

    /**
     * Blockaburra's terms of service page
     */
    terms: "/terms",

    /**
     * Blockaburra's privacy policy page
     */
    privacy: "/privacy",

    /**
     * Blockaburra's guideline pages for services
     */
    guidelines: {
        /**
         * Blockaburra's project uploading guidelines
         */
        projects: "/guidelines/uploading"
    },

    /**
     * Donation pages for sites
     */
    donate: {
        scratch: "https://www.scratchfoundation.org/donate",
        turbowarp: "https://github.com/sponsors/GarboMuffin"
    },

    /**
     * Blockaburra's project page
     */
    projects: `${ProjectApi.OriginApiUrl}/`,

    /**
     * Blockaburra's my stuff page
     */
    mystuff: `${ProjectApi.OriginApiUrl}/mystuff`,

    /**
     * Blockaburra's home page
     */
    home: "https://blockaburra.pages.dev/",

    /**
     * Blockaburra's packager page
     */
    packager: "/PenguinMod-Packager",

    /**
     * Blockaburra's unofficial wiki
     */
    wiki: "https://github.com/Blockaburra",

    /**
     * Blockaburra's Discord invite
     */
    discord: "https://github.com/Blockaburra/Blockaburra-Home/issues",

    /**
     * Scratch's website
     */
    scratch: "https://scratch.mit.edu",

    /**
     * TurboWarp's website
     */
    turbowarp: "https://turbowarp.org",

    /**
     * Blockaburra's github page
     */
    github: "https://github.com/Blockaburra",

    /**
     * Blockaburra's basic API
     */
    basicApi: "https://blockaburra-api.blockaburra.workers.dev/",

    /**
     * The admin panel for pm projects api
     */
    adminPanel: "/panel"
}
