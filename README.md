# Consentify for Sanity

Adds the [Consentify](https://www.consentify.app) cookie consent banner to a site built with Sanity.

Sanity is headless: the Studio holds the content, and your own frontend renders the pages. So this package has two parts.

- **In Sanity Studio**, a Consentify tool where you save your public token and find the code for your frontend.
- **In your frontend**, a small React component that prints the Consentify script, plus helpers for other frameworks.

![The Consentify tool in Sanity Studio](screenshots/studio-tool.png)

## What Consentify does

- Shows a cookie banner you design in the Consentify dashboard, in the visitor's language.
- Holds analytics and marketing tags (Google Analytics, Google Tag Manager, Meta Pixel and others) back until the visitor has consented.
- Keeps a consent log with timestamp and policy version.
- Lets an agency manage every client site from one dashboard.

Consentify has a free plan. See [consentify.app](https://www.consentify.app) for plans and prices.

## Requirements

Sanity Studio v6 (6.27 or later) or v7, and Node.js 22.12 or later. The frontend components need React 19.2 or later. The package is ESM only.

## Setup

### 1. In the Studio

```bash
npm install sanity-plugin-consentify
```

```ts
// sanity.config.ts
import { defineConfig } from "sanity";
import { consentify } from "sanity-plugin-consentify";

export default defineConfig({
  // ...
  plugins: [consentify()],
});
```

Then:

1. Create an account at [consentify.app](https://www.consentify.app) and add your domain.
2. Copy the domain's public token from the [Consentify dashboard](https://www.consentify.app/dashboard?platform=sanity).
3. Open the **Consentify** tool in the Studio, paste the token and save. You can paste the whole script tag, the token is picked out of it.

### 2. In the frontend

Install the package in the frontend too, and render the script first inside `<head>`. In Next.js (App Router):

```tsx
// app/layout.tsx
import {
  CONSENTIFY_SETTINGS_QUERY,
  ConsentifyScript,
  resolveConsentifyToken,
} from "sanity-plugin-consentify/react";
import { client } from "@/sanity/client";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await client.fetch(CONSENTIFY_SETTINGS_QUERY);

  return (
    <html lang="en">
      <head>
        <ConsentifyScript token={resolveConsentifyToken(settings)} />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

It has to come first. The script must set its consent defaults before analytics and marketing tags run, or they have already set their cookies by the time the visitor sees the banner.

Deploy, open a page and check that the banner shows.

You do not have to read the token from Sanity. A token from an environment variable works just as well:

```tsx
<ConsentifyScript token={process.env.NEXT_PUBLIC_CONSENTIFY_TOKEN} />
```

### Remove the tags Consentify now loads

Every analytics or marketing tool you switch on in Consentify has to be removed from your own code. Otherwise it loads twice, and your copy loads before consent.

### Let visitors change their mind

```tsx
import { ConsentifyRevokeButton } from "sanity-plugin-consentify/react";

<ConsentifyRevokeButton className="footer-link">Cookie settings</ConsentifyRevokeButton>
```

Consentify opens the banner again when it is clicked. Any button or link with the id `revoke-consent-btn` does the same.

### Cookie declaration and consent receipt

For the privacy or cookie page. Consentify fills the first with an up-to-date table of the site's cookies, and the second with the visitor's own choice.

```tsx
import {
  ConsentifyConsentReceipt,
  ConsentifyCookieDeclaration,
} from "sanity-plugin-consentify/react";

<ConsentifyCookieDeclaration />
<ConsentifyConsentReceipt />
```

### Several sites on one dataset

A token in Consentify belongs to one domain. When one dataset serves several sites, add each hostname with its own token under **Other sites that read this dataset** in the tool, and pass the hostname when you resolve the token:

```tsx
import { headers } from "next/headers";

const host = (await headers()).get("host");
<ConsentifyScript token={resolveConsentifyToken(settings, host)} />
```

`www.` is ignored when matching. A hostname with no entry falls back to the public token.

### Draft mode and the Presentation tool

Editors should not get a cookie banner while they preview content. Switch the script off there:

```tsx
import { draftMode } from "next/headers";

<ConsentifyScript token={token} enabled={!(await draftMode()).isEnabled} />
```

### Other frameworks

`sanity-plugin-consentify/script` has the same helpers with no React and no dependencies, for Astro, SvelteKit, Nuxt and others:

```ts
import {
  CONSENTIFY_SETTINGS_QUERY,
  consentifyScriptTag,
  consentifyScriptUrl,
  resolveConsentifyToken,
} from "sanity-plugin-consentify/script";

const token = resolveConsentifyToken(await client.fetch(CONSENTIFY_SETTINGS_QUERY), hostname);
const tag = token ? consentifyScriptTag(token) : "";
// <script async src="https://www.consentify.app/api/gateway?token=..."></script>
```

## Reference

### `sanity-plugin-consentify`

| Export | What it is |
| --- | --- |
| `consentify()` | The Studio plugin. Adds the Consentify tool. |

### `sanity-plugin-consentify/react`

| Export | What it is |
| --- | --- |
| `<ConsentifyScript token enabled? nonce? />` | The script tag. Renders nothing without a token or with `enabled={false}`. |
| `<ConsentifyRevokeButton>` | A `<button>` that opens the banner again. Takes every button prop except `id`. |
| `<ConsentifyCookieDeclaration />` | The element Consentify fills with the cookie table. |
| `<ConsentifyConsentReceipt />` | The element Consentify fills with the visitor's own choice. |

It also exports everything in `sanity-plugin-consentify/script`.

### `sanity-plugin-consentify/script`

| Export | What it is |
| --- | --- |
| `CONSENTIFY_SETTINGS_QUERY` | GROQ query for the settings saved by the tool. |
| `resolveConsentifyToken(settings, hostname?)` | The token for a hostname, or `null`. |
| `consentifyScriptUrl(token)` | The script URL. |
| `consentifyScriptTag(token)` | The script tag as a string. |
| `normalizeToken(input)` | Picks the token out of a pasted script tag or URL. |

## Where the token is stored

The tool saves one document in your dataset, with the id and type `consentifySettings`. It is written directly, without a draft, and it is not part of your schema, so it does not show up in your document lists.

The token is public. It identifies your domain and ends up in the HTML of every page, so it is fine for it to be readable in a public dataset.

## External service

The package makes the visitor's browser load a script from `https://www.consentify.app/api/gateway?token=YOUR_TOKEN`. The public token identifies your domain. The package itself sends nothing from your Studio or your server. The Consentify script records consent decisions as described in the [privacy policy](https://www.consentify.app/privacy).

- [Terms of Service](https://www.consentify.app/tos)
- [Privacy Policy](https://www.consentify.app/privacy)
- [Data Processing Agreement](https://www.consentify.app/dpa)

## Development

```bash
npm install
npm run typecheck
npm run lint
npm test          # builds, then runs the unit tests
```

| Path | What it is |
| --- | --- |
| `src/index.ts` | The Studio plugin. |
| `src/studio/` | The tool shown in the Studio. |
| `src/react.tsx` | The frontend components. Must not import from `sanity` or `@sanity/ui`. |
| `src/script.ts` | Token and script helpers with no dependencies. |

### Releasing a new version

1. Raise `version` in `package.json` and add the change to `CHANGELOG.md`.
2. Run `npm publish`. It lints, builds and tests first.

## License

MIT
