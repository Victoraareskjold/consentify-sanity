import { Box, Button, Card, Container, Flex, Heading, Text, TextInput } from "@sanity/ui";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent, ReactElement, ReactNode } from "react";
import { useClient } from "sanity";
import {
  CONSENTIFY_SETTINGS_ID,
  CONSENTIFY_SETTINGS_TYPE,
  consentifyScriptTag,
  normalizeToken,
} from "../script.js";

const DASHBOARD_URL = "https://www.consentify.app/dashboard?platform=sanity";
const TOKEN_PLACEHOLDER = "your-public-token";

interface DomainRow {
  _key: string;
  hostname: string;
  token: string;
}

interface SettingsDocument {
  publicToken?: string;
  domains?: Partial<DomainRow>[];
}

type Status =
  | { kind: "idle" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

function randomKey(): string {
  return Math.random().toString(36).slice(2, 14);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const REACT_SNIPPET = `// app/layout.tsx (Next.js App Router)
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
}`;

const REVOKE_SNIPPET = `import { ConsentifyRevokeButton } from "sanity-plugin-consentify/react";

<ConsentifyRevokeButton>Cookie settings</ConsentifyRevokeButton>`;

function Section(props: { title: string; children: ReactNode }): ReactElement {
  return (
    <Card padding={4} radius={3} shadow={1}>
      <Flex direction="column" gap={4}>
        <Heading as="h2" size={1}>
          {props.title}
        </Heading>
        {props.children}
      </Flex>
    </Card>
  );
}

function CodeBlock(props: { code: string }): ReactElement {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(() => {
    navigator.clipboard.writeText(props.code).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => setCopied(false),
    );
  }, [props.code]);

  return (
    <Card tone="transparent" border radius={2} padding={3}>
      <Flex direction="column" gap={3}>
        <Box style={{ overflowX: "auto" }}>
          <pre
            style={{
              margin: 0,
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            <code>{props.code}</code>
          </pre>
        </Box>
        <Flex>
          <Button
            mode="ghost"
            fontSize={1}
            padding={2}
            text={copied ? "Copied" : "Copy"}
            onClick={copy}
          />
        </Flex>
      </Flex>
    </Card>
  );
}

function ExternalLink(props: { href: string; children: ReactNode }): ReactElement {
  return (
    <a href={props.href} target="_blank" rel="noopener noreferrer">
      {props.children}
    </a>
  );
}

/**
 * The Consentify tool. Saves the public token (and one token for each extra
 * hostname) in a single document, and shows the code the frontend needs.
 *
 * The document is written directly, without a draft: there is nothing to
 * review, and the frontend should see a new token at once.
 */
export function ConsentifyTool(): ReactElement {
  const client = useClient({ apiVersion: "2024-10-01" });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [token, setToken] = useState("");
  const [domains, setDomains] = useState<DomainRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    client
      .getDocument<SettingsDocument>(CONSENTIFY_SETTINGS_ID)
      .then((doc) => {
        if (cancelled) return;
        setToken(doc?.publicToken ?? "");
        setDomains(
          (doc?.domains ?? []).map((row) => ({
            _key: row._key ?? randomKey(),
            hostname: row.hostname ?? "",
            token: row.token ?? "",
          })),
        );
      })
      .catch((error: unknown) => {
        if (!cancelled) setStatus({ kind: "error", message: errorMessage(error) });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  const updateDomain = useCallback((key: string, patch: Partial<DomainRow>) => {
    setStatus({ kind: "idle" });
    setDomains((rows) => rows.map((row) => (row._key === key ? { ...row, ...patch } : row)));
  }, []);

  const save = useCallback(
    (event: FormEvent) => {
      event.preventDefault();

      // Pasting the whole script tag is as common as pasting the token.
      const cleanToken = normalizeToken(token);
      const cleanDomains = domains
        .map((row) => ({
          _key: row._key,
          hostname: row.hostname.trim(),
          token: normalizeToken(row.token),
        }))
        .filter((row) => row.hostname || row.token);

      setSaving(true);
      setStatus({ kind: "idle" });
      client
        .createOrReplace({
          _id: CONSENTIFY_SETTINGS_ID,
          _type: CONSENTIFY_SETTINGS_TYPE,
          publicToken: cleanToken,
          domains: cleanDomains,
        })
        .then(() => {
          setToken(cleanToken);
          setDomains(cleanDomains);
          setStatus({ kind: "saved" });
        })
        .catch((error: unknown) => {
          setStatus({ kind: "error", message: errorMessage(error) });
        })
        .finally(() => setSaving(false));
    },
    [client, domains, token],
  );

  const shownToken = normalizeToken(token) || TOKEN_PLACEHOLDER;

  return (
    <Box padding={4} style={{ height: "100%", overflowY: "auto", boxSizing: "border-box" }}>
      <Container width={1}>
        <Flex direction="column" gap={5} paddingY={4}>
          <Flex direction="column" gap={4}>
            <Heading as="h1" size={3}>
              Consentify cookie banner
            </Heading>
            <Text muted>
              Consentify shows the cookie banner on your site and holds analytics and marketing
              tags back until the visitor has consented. The banner is designed and managed in the
              Consentify dashboard.
            </Text>
            <Flex>
              <Button
                as="a"
                href={DASHBOARD_URL}
                target="_blank"
                rel="noopener noreferrer"
                tone="primary"
                text="Open the Consentify dashboard"
              />
            </Flex>
          </Flex>

          <Section title="1. Save your public token">
            <Text size={1} muted>
              Create a free account at{" "}
              <ExternalLink href="https://www.consentify.app">consentify.app</ExternalLink>, add
              your site&apos;s domain and copy its public token from the dashboard. You can paste
              the whole script tag, the token is picked out of it.
            </Text>
            <form onSubmit={save}>
              <Flex direction="column" gap={4}>
                <Flex direction="column" gap={2}>
                  <Text as="label" size={1} weight="medium" htmlFor="consentify-public-token">
                    Public token
                  </Text>
                  <TextInput
                    id="consentify-public-token"
                    value={token}
                    disabled={loading}
                    placeholder={TOKEN_PLACEHOLDER}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => {
                      setStatus({ kind: "idle" });
                      setToken(event.currentTarget.value);
                    }}
                  />
                </Flex>

                <Flex direction="column" gap={3}>
                  <Text size={1} weight="medium">
                    Other sites that read this dataset
                  </Text>
                  <Text size={1} muted>
                    A token in Consentify belongs to one domain. If this dataset serves several
                    sites, give each hostname its own token. A hostname with no entry uses the
                    public token above.
                  </Text>
                  {domains.map((row) => (
                    <Flex key={row._key} gap={2} align="center">
                      <Box flex={1}>
                        <TextInput
                          aria-label="Hostname"
                          value={row.hostname}
                          placeholder="example.no"
                          autoComplete="off"
                          spellCheck={false}
                          onChange={(event) =>
                            updateDomain(row._key, { hostname: event.currentTarget.value })
                          }
                        />
                      </Box>
                      <Box flex={1}>
                        <TextInput
                          aria-label="Public token"
                          value={row.token}
                          placeholder={TOKEN_PLACEHOLDER}
                          autoComplete="off"
                          spellCheck={false}
                          onChange={(event) =>
                            updateDomain(row._key, { token: event.currentTarget.value })
                          }
                        />
                      </Box>
                      <Button
                        mode="bleed"
                        tone="critical"
                        text="Remove"
                        onClick={() => {
                          setStatus({ kind: "idle" });
                          setDomains((rows) => rows.filter((other) => other._key !== row._key));
                        }}
                      />
                    </Flex>
                  ))}
                  <Flex>
                    <Button
                      mode="ghost"
                      text="Add a hostname"
                      disabled={loading}
                      onClick={() =>
                        setDomains((rows) => [
                          ...rows,
                          { _key: randomKey(), hostname: "", token: "" },
                        ])
                      }
                    />
                  </Flex>
                </Flex>

                <Flex gap={3} align="center">
                  <Button
                    type="submit"
                    tone="primary"
                    text="Save"
                    loading={saving}
                    disabled={loading || saving}
                  />
                  <div role="status" aria-live="polite">
                    {status.kind === "saved" && (
                      <Text size={1} muted>
                        Saved.
                      </Text>
                    )}
                  </div>
                </Flex>
                {status.kind === "error" && (
                  <Card tone="critical" padding={3} radius={2} role="alert">
                    <Text size={1}>Could not reach the settings document: {status.message}</Text>
                  </Card>
                )}
              </Flex>
            </form>
          </Section>

          <Section title="2. Add the script to your frontend">
            <Text size={1} muted>
              Sanity is headless, so the Studio cannot put the banner on your site. Your frontend
              does. Install <code>sanity-plugin-consentify</code> there too and render the script
              first inside <code>&lt;head&gt;</code>, ahead of analytics and marketing tags. This
              example reads the token you saved above:
            </Text>
            <CodeBlock code={REACT_SNIPPET} />
            <Text size={1} muted>
              Not using React? Print this tag first inside <code>&lt;head&gt;</code> on every page:
            </Text>
            <CodeBlock code={consentifyScriptTag(shownToken)} />
          </Section>

          <Section title="3. Finish the setup">
            <Text size={1} muted>
              Remove every analytics or marketing tool you switch on in Consentify (Google
              Analytics, Google Tag Manager, Meta Pixel and others) from your own code. Otherwise
              it loads twice, and your copy loads before consent.
            </Text>
            <Text size={1} muted>
              Give visitors a way to change their mind, usually a link in the footer:
            </Text>
            <CodeBlock code={REVOKE_SNIPPET} />
            <Text size={1} muted>
              Then deploy, open your site and check that the banner shows.
            </Text>
          </Section>

          <Text size={1} muted>
            <ExternalLink href="https://www.consentify.app/docs">Documentation</ExternalLink>
            {" · "}
            <ExternalLink href="https://www.consentify.app/privacy">Privacy</ExternalLink>
            {" · "}
            <ExternalLink href="https://www.consentify.app/tos">Terms</ExternalLink>
          </Text>
        </Flex>
      </Container>
    </Box>
  );
}
