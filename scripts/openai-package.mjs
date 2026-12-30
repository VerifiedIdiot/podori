// Prints mcp.json or plugin.json for the OpenAI package. package-skills.sh runs it.
import { execFileSync } from 'node:child_process';
import { isIP } from 'node:net';

const [file, value] = process.argv.slice(2);
const url = URL.canParse(value) ? new URL(value) : undefined;
const reserved = /(^|\.)(example|test|invalid|localhost|local|internal|example\.(com|net|org))$/;
if (!url || url.href !== value || url.protocol !== 'https:' || url.port || url.username || url.pathname !== '/mcp' || url.search || url.hash
  || !url.hostname.includes('.') || isIP(url.hostname) || reserved.test(url.hostname)) {
  console.error('Give the URL of the deployed server in the form https://HOST/mcp.');
  process.exit(1);
}

const read = path => JSON.parse(execFileSync('git', ['show', `HEAD:${path}`], { encoding: 'utf8' }));
const { interface: listing, longDescriptionNote, koreanNote, review, release_notes } = read('listing/openai.json');
const manifest = read('plugin.json');
const openai = manifest.extensions['com.openai'];
const korean = openai.publication.translations['ko-KR'];
Object.assign(openai.interface, listing, { longDescription: `${openai.interface.longDescription}\n\n${longDescriptionNote}` });
korean.description += `\n\n${koreanNote}`;
openai.publication.release_notes = release_notes;
openai.review = review;

console.log(JSON.stringify(file === 'plugin.json' ? manifest : {
  $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
  mcpServers: { 'podori-criteria': { type: 'streamable-http', url: value, extensions: { 'com.openai': { auth: { type: 'none' } } } } },
}, null, 2));
