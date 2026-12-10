/**
 * Everything a frontend needs to load Consentify, with no dependencies.
 *
 * Kept apart from the Studio plugin (index.ts) and the React components
 * (react.tsx), so a frontend in any framework can import it without pulling
 * in Sanity Studio or React.
 */

export const GATEWAY_URL = "https://www.consentify.app/api/gateway";

/** A button or link with this id opens the banner again when clicked. */
export const REVOKE_BUTTON_ID = "revoke-consent-btn";

/** Consentify fills an element with this id with the site's cookie table. */
export const COOKIE_DECLARATION_ID = "consentify-cookie-declaration";

/** Consentify fills an element with this id with the visitor's own choice. */
export const CONSENT_RECEIPT_ID = "consentify-consent-state";

/**
 * The document the Studio tool saves the tokens in. The id has no dot, so the
 * document is readable without a Sanity token in a public dataset. That is
 * fine: the Consentify token is public, it ends up in the page's HTML anyway.
 */
export const CONSENTIFY_SETTINGS_ID = "consentifySettings";
export const CONSENTIFY_SETTINGS_TYPE = "consentifySettings";

/** GROQ query for the settings saved by the Studio tool. */
export const CONSENTIFY_SETTINGS_QUERY = `*[_id == "${CONSENTIFY_SETTINGS_ID}"][0]{publicToken, domains[]{hostname, token}}`;

export interface ConsentifyDomain {
  hostname?: string | null;
  token?: string | null;
}

/** The shape CONSENTIFY_SETTINGS_QUERY returns. */
export interface ConsentifySettings {
  publicToken?: string | null;
  domains?: ConsentifyDomain[] | null;
}

/**
 * Turns whatever was pasted into a bare token. People copy the whole script
 * tag or its URL from the Consentify dashboard as often as the token itself.
 */
export function normalizeToken(input: string | null | undefined): string {
  const value = (input ?? "").trim();
  const match = /[?&]token=([^&"'\s<>]+)/.exec(value);
  if (!match?.[1]) {
    return value;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/** The script URL for a token. */
export function consentifyScriptUrl(token: string): string {
  // encodeURIComponent leaves nothing that can break out of an attribute.
  return `${GATEWAY_URL}?token=${encodeURIComponent(normalizeToken(token))}`;
}

/**
 * The same tag the Consentify dashboard hands out, for frontends that write
 * HTML as a string.
 */
export function consentifyScriptTag(token: string): string {
  return `<script async src="${consentifyScriptUrl(token)}"></script>`;
}

function bareHostname(hostname: string): string {
  const host = hostname
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
    .replace(/[/:?#].*$/, "");
  return host.startsWith("www.") ? host.slice(4) : host;
}

/**
 * The token for a hostname: its own entry in `domains` first (with or without
 * "www."), then the shared `publicToken`. Returns null when there is nothing
 * to load. A token in Consentify belongs to one domain, so a dataset that
 * serves several sites needs one token for each.
 */
export function resolveConsentifyToken(
  settings: ConsentifySettings | null | undefined,
  hostname?: string | null,
): string | null {
  if (!settings) {
    return null;
  }
  if (hostname && settings.domains?.length) {
    const bare = bareHostname(hostname);
    for (const domain of settings.domains) {
      const token = normalizeToken(domain?.token);
      if (token && domain?.hostname && bareHostname(domain.hostname) === bare) {
        return token;
      }
    }
  }
  return normalizeToken(settings.publicToken) || null;
}
