import { definePlugin } from "sanity";
import { ConsentifyIcon } from "./studio/ConsentifyIcon.js";
import { ConsentifyTool } from "./studio/ConsentifyTool.js";

/**
 * Adds a Consentify tool to Sanity Studio: it saves the domain's public token
 * in the dataset and shows the code the frontend needs.
 *
 * Sanity is headless, so the Studio cannot put the banner on the site itself.
 * The frontend does that, with `sanity-plugin-consentify/react` or the plain
 * script tag.
 */
export const consentify = definePlugin({
  name: "sanity-plugin-consentify",
  tools: (prev) => [
    ...prev,
    {
      name: "consentify",
      title: "Consentify",
      icon: ConsentifyIcon,
      component: ConsentifyTool,
    },
  ],
});

export {
  CONSENTIFY_SETTINGS_ID,
  CONSENTIFY_SETTINGS_QUERY,
  CONSENTIFY_SETTINGS_TYPE,
} from "./script.js";
export type { ConsentifyDomain, ConsentifySettings } from "./script.js";
