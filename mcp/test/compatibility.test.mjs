import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, realpathSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

function documents(root) {
  return readdirSync(root,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?documents(join(root,entry.name)):entry.name.endsWith('.md')?[join(root,entry.name)]:[]);
}
test('A11: each existing skill remains self-contained without MCP and doubt remains non-executing', () => {
  const names=['podori','podori-egov','podori-doubt','podori-trap','podori-cve','podori-sandbox'];
  for(const name of names) {
    const root=resolve('..','skills',name), skill=readFileSync(join(root,'SKILL.md'),'utf8');
    assert.ok(existsSync(join(root,'LICENSE')), `Missing LICENSE in ${name}`);
    assert.match(skill,new RegExp(`^name: ${name}$`,'m'));
    const frontmatter=skill.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
    const metadata=frontmatter?.match(/^metadata:\r?\n((?:[ \t]+[^\r\n]*(?:\r?\n|$)|\r?\n)*)/m)?.[1];
    assert.match(metadata ?? '',/^ {2}version: (["'])\d+\.\d+\.\d+(?:[-+][\w.-]+)?\1\r?$/m);
    const version = metadata.match(/^ {2}version: (["'])([^"']+)\1\r?$/m)?.[2];
    assert.equal(version, JSON.parse(readFileSync('package.json', 'utf8')).version, `${name} version must match MCP`);
    if (name === 'podori-sandbox') {
      assert.match(skill, /Execution requires a separately prepared local MCP server\./);
      assert.match(skill, /This instruction package does not include that runtime\./);
    } else {
      assert.match(skill,/No other podori skill is required or invoked\./);
    }
    for(const file of documents(root))for(const match of readFileSync(file,'utf8').matchAll(/\]\(([^)]+)\)/g)) {
      const target=match[1].split('#')[0];
      if(target && !/^[a-z]+:/.test(target)) {
        const destination=resolve(dirname(file),target);
        assert.ok(destination.startsWith(root+'/'),`A packaged reference leaves ${name}: ${target}`);
        assert.ok(existsSync(destination),`Missing packaged reference in ${name}: ${target}`);
        assert.ok(realpathSync(destination).startsWith(realpathSync(root)+'/'), `A packaged reference leaves ${name}: ${target}`);
      }
    }
  }
  const doubt=readFileSync('../skills/podori-doubt/SKILL.md','utf8');
  assert.match(doubt,/Never add suspect packages, .* to a system or project\. Never import, build, or execute them\./);
  assert.match(doubt,/read-only dependency and image inspection/);
});
test('A12: client adapters match the Agent Plugins manifest and add only the six skills', () => {
  const read=file=>JSON.parse(readFileSync(join('..',file),'utf8'));
  const plugin=read('plugin.json');
  assert.equal(plugin.$schema,'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
  assert.equal(plugin.version,read('mcp/package.json').version,'Plugin version must match MCP');
  assert.deepEqual(Object.keys(plugin.extensions),['com.openai']);
  const {interface:listing,publication}=plugin.extensions['com.openai'];
  assert.deepEqual(Object.keys(plugin.extensions['com.openai']),['interface','publication'],'The OpenAI extension must hold listing text only');
  assert.deepEqual(Object.keys(publication),['translations'],'The OpenAI extension must hold listing text only');
  // OpenAI submission limits: a longer text uploads but cannot be submitted.
  for(const text of [listing.displayName,listing.shortDescription,...Object.values(publication.translations).map(t=>t.subtitle)])assert.ok(text.length<=30,`Listing text exceeds 30 characters: ${text}`);
  assert.ok(listing.defaultPrompt.length<=3 && listing.defaultPrompt.every(prompt=>prompt.length<=128),'Starter prompts exceed the limit');
  assert.equal(listing.composerIcon,listing.logo);
  const icon=readFileSync(join('..',listing.logo));
  assert.equal(icon.subarray(1,4).toString(),'PNG');
  assert.ok(icon.readUInt32BE(16)===icon.readUInt32BE(20) && icon.readUInt32BE(16)>=128,'The icon must be a square PNG');
  // Every other adapter key could load a component.
  const metadata=['author','description','homepage','license','name','repository','version'];
  const directory={icon:listing.logo,supportUrl:listing.supportURL,privacyPolicyUrl:listing.privacyPolicyURL};
  for(const file of ['.claude-plugin/plugin.json','gemini-extension.json']) {
    const adapter=read(file);
    for(const key of ['name','version','description'])assert.ok(key in adapter,`${file} must set ${key}`);
    for(const [key,value] of Object.entries(adapter)) {
      assert.ok(metadata.includes(key) || key in directory,`Unexpected key in ${file}: ${key}`);
      assert.deepEqual(value,directory[key] ?? plugin[key],`${file} ${key} must match plugin.json`);
    }
  }
  const { plugins }=read('.claude-plugin/marketplace.json');
  assert.deepEqual(plugins,[{name:plugin.name,source:'./',description:plugin.description}],'Unexpected marketplace entry');
  assert.deepEqual(readdirSync('../skills').filter(name=>!name.startsWith('.')).sort(),['podori','podori-cve','podori-doubt','podori-egov','podori-sandbox','podori-trap']);
  // Clients load these root paths automatically. package.json makes Claude Code install dependencies.
  for(const path of ['.mcp.json','mcp.json','package.json','hooks','hooks.json','agents','commands','.lsp.json','monitors','bin','output-styles','workflows','themes','policies','GEMINI.md','SKILL.md','settings.json'])
    assert.ok(!existsSync(join('..',path)),`The plugin root must not contain ${path}`);
});
