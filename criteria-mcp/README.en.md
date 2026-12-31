# Criteria lookup MCP server

[한국어](README.md) | English

A remote MCP server that looks up the 20 design and 49 implementation criteria in MOIS Notice 2025-1, Appendix 3. It is read-only and has no state or sign-in. It is deployed at `https://podori-criteria.podori-criteria-mcp.workers.dev/mcp`. The plugin that connects to it is not listed in the OpenAI directory yet.

The podori skills work the same without this server. On a closed network, use the skills alone. Only the package for the OpenAI plugin directory connects to it.

| Tool | Function |
|---|---|
| `search_criteria` | Search criteria by symptom or weakness name, CWE, stage, language, or eGovFrame version |
| `get_criterion` | Show when one criterion applies, what to check, what to test, the guide page, and the version rules |
| `create_checklist` | Create a Markdown checklist for a review scope and list the criteria that the topics left out |

Do not send source code, files, secrets, or personal data. The server accepts request bodies up to 16 KiB and search text up to 120 characters, and it writes no logs. A result is not certification or an audit.

## Where the content comes from

`build.ts` reads the [`podori-egov` references](../skills/podori-egov/references/government-baseline.md) and writes `src/criteria.json`. Edit the criteria text only in those files. The build fails if a criterion is missing or a table changes shape.

`data/search-terms.json` holds only what the references do not have.

- **Korean criterion names:** These come from the Appendix 3 PDF. Its SHA-256 matched the value in `source-baseline.json`.
- **CWE IDs, topics, search terms, and links between design and implementation:** podori chose these. The CWE IDs and names were checked at [MITRE CWE](https://cwe.mitre.org/). They were not compared with the CWE references in the KISA guide.

## Run it locally

You need Node.js 24 or later.

```sh
npm ci --ignore-scripts
npm test
npm start
```

Connect over Streamable HTTP at `http://127.0.0.1:8787/mcp`. Set `PORT` to change the port.

## Deploy

`src/handler.ts` takes a standard `Request` and returns a `Response`, so any host that supports them can run it. The Cloudflare Workers settings are in `deploy/`.

```sh
npm ci --ignore-scripts && npm run build
npx wrangler@4.177.0 deploy -c deploy/wrangler.jsonc
```

| Variable | Use |
|---|---|
| `OPENAI_APPS_CHALLENGE` | OpenAI domain verification token. `/.well-known/openai-apps-challenge` returns only this value as plain text, or 404 when it is not set |
| `ALLOWED_ORIGINS` | Comma-separated hostnames of allowed browser clients. Requests without an `Origin` header always pass |

The submission steps are in the [OpenAI submission guide](../listing/OPENAI.md) (Korean).
