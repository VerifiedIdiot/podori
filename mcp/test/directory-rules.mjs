// Text rules of the Anthropic plugin directory check "Commands in the plugin's text".
// The directory publishes the kinds of text, not its word list, so these patterns are wider than its examples.
const rules = {
  'install or download step': /\b(?:un|re|pre)?install\w*|\bdownload\w*|설치|다운로드|내려받/gi,
  'web address': /\b[a-z][a-z\d+.-]*:\/\/|\bwww\.|\bmailto:/gi,
  'shell command': /^ *(?:```|~~~) *(?:sh|bash|zsh|shell|console|terminal|powershell|bat|cmd)\b|\bshells?\b|\b(?:curl|wget|bash|zsh|sudo|chmod|chown|kubectl|docker|podman|javac|awk|xargs|powershell|osascript|ssh|scp)\b|\b(?:java|node|python3?|deno|sh|sed|rm|cd|eval) +["'./~-]|\bgit +(?:-|[a-z]+-[a-z]+\b|(?:add|clone|commit|diff|log|merge|pull|push|show|status|switch|checkout|fetch|init)\b)|^ *[$>%] +\w+ .*$|쉘 명령|셸/gm,
  'package manager': /\b(?:npm|npx|pnpm|yarn|bun|pip3?|pipx|uvx?|poetry|conda|brew|homebrew|apt|apt-get|dnf|yum|apk|cargo|gem|composer|nuget|mvn|maven|gradlew?)\b/gi,
  // The directory refused 1.5.3 for "install" in five files. JDK is the only text that all five share and that no skill file before them in the list has.
  'development tool': /\b(?:Open)?JDK\b|\b(?:JRE|SDK|SDKMAN|nvm|pyenv|rustup)\b|\bNode\.?js\b/gi,
  'variable or option': /\$[\w{(]|%[A-Z_]{2,}%|\b(?:JAVA_HOME|PODORI_CASE_OUT)\b|(?<![\w-])--[a-z][\w-]*/gi,
  'settings, credentials or hooks': /\bsettings?\b|\bcredentials?\b|\bkubeconfig\b|\bhooks?\b|\b(?:SessionStart|SessionEnd|PreToolUse|PostToolUse|UserPromptSubmit|SubagentStop|PreCompact)\b|(?<![\w/])\.(?:mcp\.json|env|npmrc|netrc|pypirc|pth|bashrc|zshrc|profile|gitconfig|claude|codex|agents|cursor|vscode|aws|ssh)\b|\bsetup\.py\b/gi,
  'agent file or start of another agent': /\b(?:CLAUDE|AGENTS|GEMINI|CODEX)(?:\.local)?\.md\b|\bsub-?agents?\b|\bspawn\w*|\b(?:launch|start|run|invoke|call) (?:\w+ )?(?:another|other|a new|a second) (?:AI )?agents?\b/gi,
  'character code': /&#?\w+;|\\u[\da-f]{4}|\\x[\da-f]{2}/gi,
  'code that looks like an address': /(?<![\w@-])[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|edu|gov|io|ai|app|dev|top|xyz|info|biz|name|id|me|to|do|tv|cc|co|kr|us|uk|page|site|online|link|zip|mov|run|sh|local|host|cloud|systems|tools|security|parent|self|document|location)\b/g,
  // The directory refused 1.6.1 for "download, web address, or link" in the five files of the CSRF cases. Only those files had these three kinds of text.
  'source file name': /\b[\w-]+\.java\b(?::\d+)?/g,
  'path in the repository': /\bskills\/podori[\w-]*\/[\w./-]+/g,
  'document type': /\bDTDs?\b|<!DOCTYPE\b/g,
  'link that is not plain': /!\[|\]\([^)]*\s[^)]*\)|\]\(<|\]\[[^\]]*\]|^ *\[[^\]]+\]: |<(?:https?:|a[\s>]|img[\s>]|script|iframe)|\]\((?:javascript|data):/gim,
};

// The directory refused 1.6.0, an update of a published plugin, for "download, web address, or link" in PRIVACY.md and four skill files. Its list did not name these two files.
const mayHoldAddresses = ['README.md', '.claude-plugin/plugin.json'];

// Text that stays, with the reason. Only this exact text in this file is allowed.
const updater = 'skills/podori-cve/scripts/update_cves.py', disclosure = 'Tells the user which program the CVE update uses for its network access';
export const exceptions = [
  ...['npm', 'Maven', 'PyPI'].map(name => ({ file: updater, text: `'https://osv-vulnerabilities.storage.googleapis.com/${name}/all.zip'`, reason: 'OSV data that podori-cve gets when the user calls it' })),
  { file: updater, text: "'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'", reason: 'CISA KEV data that podori-cve gets when the user calls it' },
  ...['notice', 'info'].map(name => ({ file: updater, text: `'https://knvd.krcert.or.kr/rss/security/${name}'`, reason: 'Public KISA feed that podori-cve gets when the user calls it' })),
  { file: 'skills/podori-cve/SKILL.md', text: '`curl`', reason: disclosure },
  { file: 'README.md', text: '`curl`', reason: disclosure },
];
const address = /https?:\/\/[^\s)"'`<>|]+/g;

export function flagged(name, text) {
  let body = mayHoldAddresses.includes(name) ? text.replace(address, 'URL') : text;
  for (const { file, text: allowed } of exceptions) if (file === name) body = body.replaceAll(allowed, 'ALLOWED');
  const found = [];
  for (const [rule, pattern] of Object.entries(rules))
    for (const match of body.matchAll(pattern))
      found.push({ name, line: body.slice(0, match.index).split('\n').length, rule, text: match[0] });
  return found;
}
