import { createMcpHandler, McpServer, originValidationResponse } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { checklist, data, get, LANGUAGES, search, STAGES, TOPICS, VERSIONS } from './criteria.ts';

export interface Config {
  /** Token from the OpenAI plugin portal. The challenge path answers 404 without it. */
  OPENAI_APPS_CHALLENGE?: string | undefined;
  /** Comma-separated hostnames of browser clients. Requests without an Origin header always pass. */
  ALLOWED_ORIGINS?: string | undefined;
}

const NO_CODE = 'Do not send source code, file contents, secrets or personal data.';
const annotations = { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true };
const text = (value: string) => ({ content: [{ type: 'text' as const, text: value }] });

const stage = z.enum(STAGES).optional().describe('Design-stage or implementation-stage criteria. Omit for both.');
const version = z.enum(VERSIONS).optional().describe('eGovFrame runtime major version.');
const query = z.string().trim().min(1).max(120)
  // A long unbroken token is more likely a key or encoded data than a search word.
  .refine(value => /^[\p{L}\p{M}\p{N} .,·_\-/'#+?:()]*$/u.test(value) && !/\S{31}/u.test(value), 'Use a short plain phrase. Code, file contents and secrets are not accepted.')
  .describe(`A symptom or weakness name in Korean or English, such as "다른 사용자의 글이 수정된다" or "path traversal". ${NO_CODE}`);

function createServer() {
  const server = new McpServer({ name: 'podori-criteria', version: data.profile }, {
    instructions: `Looks up the 20 design and 49 implementation secure-development criteria of the Korean public sector (MOIS Notice 2025-1, Appendix 3) with eGovFrame 3.x, 4.x and 5.x rules. It cannot see or review a project. ${NO_CODE}`,
  });
  server.registerTool('search_criteria', {
    title: 'Search secure-development criteria',
    description: `Finds criteria in MOIS Notice 2025-1, Appendix 3 (행정안전부고시 제2025-1호 별표 3) by symptom, weakness name, CWE ID, stage, programming language or eGovFrame version. Use it when you do not know the criterion ID. The language changes the order and notes and never hides a criterion. An eGovFrame version without a query or CWE lists the criteria that have rules for it. It searches only this fixed list, not CVEs. ${NO_CODE}`,
    inputSchema: z.strictObject({
      query: query.optional(),
      cwe: z.string().regex(/^(CWE-)?[0-9]{1,4}$/i).optional().describe('CWE ID, such as "CWE-89" or "89".'),
      stage, programming_language: z.enum(LANGUAGES).optional(), egovframe_version: version,
      limit: z.int().min(1).max(20).default(8),
    }),
    annotations,
  }, input => text(search(input)));
  server.registerTool('get_criterion', {
    title: 'Get one criterion',
    description: `Returns one criterion: when it applies, what to check, what to test, CWE IDs, the KISA guide page, related criteria and the matching eGovFrame rules. Use it when you know the ID. ${NO_CODE}`,
    inputSchema: z.strictObject({
      id: z.string().regex(/^[DI]-[1-7]-[0-9]{2}$/).describe('Criterion ID: D-category-item for design, I-category-item for implementation. For example, I-1-01 is SQL injection.'),
      egovframe_version: version,
    }),
    annotations,
  }, ({ id, egovframe_version }) => {
    const found = get(id, egovframe_version);
    return found ? text(found) : { ...text('No criterion has this ID. Use search_criteria to find it.'), isError: true };
  });
  server.registerTool('create_checklist', {
    title: 'Create a review checklist',
    description: `Returns a Markdown checklist for a review scope, with the check, the test and an empty result for each criterion, and a list of the criteria that the topics left out. Use it to plan or record a review. It does not review anything or save the checklist. ${NO_CODE}`,
    inputSchema: z.strictObject({
      stage,
      topics: z.array(z.enum(TOPICS)).max(TOPICS.length).optional().describe('What the reviewed code does. Criteria common to all code are always added. Omit for all criteria.'),
      programming_languages: z.array(z.enum(LANGUAGES)).max(LANGUAGES.length).optional(),
      egovframe_version: version,
    }),
    annotations,
  }, input => text(checklist(input)));
  return server;
}

const silent = { debug() {}, warn() {} };

/** A standard Request/Response handler. It keeps no state and logs nothing. */
export function createHandler({ OPENAI_APPS_CHALLENGE: token, ALLOWED_ORIGINS: origins = '' }: Config = {}) {
  const mcp = createMcpHandler(createServer, { maxRequestBodySize: 16_384, responseMode: 'json', maxSubscriptions: 0, logger: silent });
  const allowed = origins.split(',').map(origin => origin.trim()).filter(Boolean);
  return async (request: Request): Promise<Response> => {
    const { pathname } = new URL(request.url);
    if (pathname === '/.well-known/openai-apps-challenge' && request.method === 'GET' && token)
      return new Response(token.trim(), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    if (pathname !== '/mcp') return new Response('Not found', { status: 404 });
    return originValidationResponse(request, allowed) ?? mcp.fetch(request);
  };
}
