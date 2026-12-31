// Text rules of the Anthropic plugin directory check "Commands in the plugin's text".
// The directory publishes the kinds of text, not its word list, so these patterns are wider than its examples.
const rules = {
  'install or download step': /\b(?:un|re|pre)?install\w*|\bdownload\w*|설치|다운로드|내려받/gi,
  'shell command': /^ *(?:```|~~~) *(?:sh|bash|zsh|shell|console|terminal|powershell|bat|cmd)\b|\bshells?\b|\b(?:curl|wget|bash|zsh|sudo|chmod|chown|kubectl|docker|podman|javac|awk|xargs|powershell|osascript|ssh|scp)\b|\b(?:java|node|python3?|deno|sh|sed|rm|cd|eval) +["'./~-]|\bgit +(?:-|[a-z]+-[a-z]+\b|(?:add|clone|commit|diff|log|merge|pull|push|show|status|switch|checkout|fetch|init)\b)|^ *[$>%] +\w+ .*$|쉘 명령|셸/gm,
  'package manager': /\b(?:npm|npx|pnpm|yarn|bun|pip3?|pipx|uvx?|poetry|conda|brew|homebrew|apt|apt-get|dnf|yum|apk|cargo|gem|composer|nuget|mvn|maven|gradlew?)\b/gi,
  // The directory refused 1.5.3 for "install" in five files. JDK is the only text that all five share and that no skill file before them in the list has.
  'development tool': /\b(?:Open)?JDK\b|\b(?:JRE|SDK|SDKMAN|nvm|pyenv|rustup)\b|\bNode\.?js\b/gi,
  'variable or option': /\$[\w{(]|%[A-Z_]{2,}%|\b(?:JAVA_HOME|PODORI_CASE_OUT)\b|(?<![\w-])--[a-z][\w-]*/gi,
  'settings, credentials or hooks': /\bsettings?\b|\bcredentials?\b|\bkubeconfig\b|\bhooks?\b|\b(?:SessionStart|SessionEnd|PreToolUse|PostToolUse|UserPromptSubmit|SubagentStop|PreCompact)\b|(?<![\w/])\.(?:mcp\.json|env|npmrc|netrc|pypirc|pth|bashrc|zshrc|profile|gitconfig|claude|codex|agents|cursor|vscode|aws|ssh)\b|\bsetup\.py\b/gi,
  'agent file or start of another agent': /\b(?:CLAUDE|AGENTS|GEMINI|CODEX)(?:\.local)?\.md\b|\bsub-?agents?\b|\bspawn\w*|\b(?:launch|start|run|invoke|call) (?:\w+ )?(?:another|other|a new|a second) (?:AI )?agents?\b/gi,
  'character code': /&#?\w+;|\\u[\da-f]{4}|\\x[\da-f]{2}/gi,
  'code that looks like an address': /(?<![\w@-])[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|edu|gov|io|ai|app|dev|top|xyz|info|biz|name|id|me|to|do|tv|cc|co|kr|us|uk|page|site|online|link|zip|mov|run|sh|local|host|cloud|systems|tools|security|parent|self|document|location)\b(?!\()/g,
  'link that is not plain': /!\[|\]\([^)]*\s[^)]*\)|\]\(<|\]\[[^\]]*\]|^ *\[[^\]]+\]: |<(?:https?:|a[\s>]|img[\s>]|script|iframe)|\]\((?:javascript|data):/gim,
};

// Text that stays, with the reason. Key: rule, file pattern, exact match.
const profiles = /^skills\/podori-egov\/references\/versions\/[34]\.x\//, looksLikeAddress = 'code that looks like an address';
export const exceptions = [
  { rule: looksLikeAddress, file: profiles, text: 'java.io', reason: 'Java package in the import of the case code' },
  { rule: looksLikeAddress, file: profiles, text: 'egovCSRFAccessDenied.do', reason: 'eGovFrame request path that the case test compares' },
  { rule: looksLikeAddress, file: profiles, text: 'egovframework.com.sec.security', reason: 'eGovFrame package name that a review looks for' },
  { rule: looksLikeAddress, file: profiles, text: 'egovframework.rte.fdl.security', reason: 'eGovFrame 3.x package name that a review looks for' },
  { rule: looksLikeAddress, file: profiles, text: 'org.egovframe.rte.fdl.security', reason: 'eGovFrame 4.x package name that a review looks for' },
];

// Web addresses are allowed: "Web addresses don't stop a new plugin."
const address = /https?:\/\/[^\s)"'`<>|]+/g;

export function flagged(name, text) {
  const body = text.replace(address, 'URL'), found = [];
  for (const [rule, pattern] of Object.entries(rules))
    for (const match of body.matchAll(pattern)) {
      const line = body.slice(0, match.index).split('\n').length;
      if (!exceptions.some(e => e.rule === rule && e.file.test(name) && e.text === match[0])) found.push({ name, line, rule, text: match[0] });
    }
  return found;
}
