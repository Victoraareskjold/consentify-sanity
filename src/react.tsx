import type { ComponentPropsWithoutRef, ReactElement } from "react";
import {
  CONSENT_RECEIPT_ID,
  COOKIE_DECLARATION_ID,
  REVOKE_BUTTON_ID,
  consentifyScriptUrl,
  normalizeToken,
} from "./script.js";

export * from "./script.js";

export interface ConsentifyScriptProps {
  /** The domain's public token from the Consentify dashboard. */
  token: string | null | undefined;
  /**
   * Set to false to leave the script out, for example in draft mode or when
   * the page is shown inside Sanity's Presentation tool.
   */
  enabled?: boolean;
  /** For sites with a Content Security Policy that uses nonces. */
  nonce?: string;
}

/**
 * The Consentify script tag. Put it first inside <head>, ahead of analytics
 * and marketing tags: the script must set its consent defaults before they
 * run. Renders nothing without a token.
 *
 * A server component in Next.js, and safe in any other React framework: it
 * has no state and no effects.
 */
export function ConsentifyScript({
  token,
  enabled = true,
  nonce,
}: ConsentifyScriptProps): ReactElement | null {
  const bare = normalizeToken(token);
  if (!enabled || !bare) {
    return null;
  }
  return <script async src={consentifyScriptUrl(bare)} nonce={nonce} />;
}

export type ConsentifyRevokeButtonProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "id"
>;

/**
 * A button that opens the banner again so visitors can change their choice.
 * Usually placed in the footer. The text can say anything; Consentify finds
 * the button by its id.
 */
export function ConsentifyRevokeButton({
  children = "Cookie settings",
  type = "button",
  ...rest
}: ConsentifyRevokeButtonProps): ReactElement {
  return (
    <button {...rest} type={type} id={REVOKE_BUTTON_ID}>
      {children}
    </button>
  );
}

type PlaceholderProps = Omit<ComponentPropsWithoutRef<"div">, "id" | "children">;

/**
 * Consentify fills this with an up-to-date table of the site's cookies. For
 * the privacy or cookie page.
 */
export function ConsentifyCookieDeclaration(props: PlaceholderProps): ReactElement {
  return <div {...props} id={COOKIE_DECLARATION_ID} suppressHydrationWarning />;
}

/**
 * Shows each visitor their own choice, with buttons to change or withdraw
 * it. Goes next to the cookie declaration.
 */
export function ConsentifyConsentReceipt(props: PlaceholderProps): ReactElement {
  return <div {...props} id={CONSENT_RECEIPT_ID} suppressHydrationWarning />;
}
