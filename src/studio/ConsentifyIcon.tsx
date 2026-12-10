import type { ReactElement } from "react";

/** A shield with a check mark, drawn to sit beside Sanity's own tool icons. */
export function ConsentifyIcon(): ReactElement {
  return (
    <svg
      data-sanity-icon="consentify"
      width="1em"
      height="1em"
      viewBox="0 0 25 25"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M12.5 4.5 6 7v5.2c0 3.7 2.6 6.9 6.5 8.3 3.9-1.4 6.5-4.6 6.5-8.3V7l-6.5-2.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="m9.7 12.6 2 2 3.6-4"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
