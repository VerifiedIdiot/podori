// Text rules of the Anthropic plugin directory check "Commands in the plugin's text".
// The directory publishes the kinds of text, not its word list, so these patterns are wider than its examples.
const rules = {
  'install or download step': /\b(?:un|re|pre)?install\w*|\bdownload\w*|설치|다운로드|내려받/gi,
  'web address': /\b[a-z][a-z\d+.-]*:\/\/|\bwww\.|\bmailto:/gi,
  'shell command': /^ *(?:```|~~~) *(?:sh|bash|zsh|shell|console|terminal|powershell|bat|cmd)\b|\bshells?\b|\b(?:curl|wget|bash|zsh|sudo|chmod|chown|kubectl|docker|podman|javac|awk|xargs|powershell|osascript|ssh|scp)\b|\b(?:java|node|python3?|deno|sh|sed|rm|cd|eval) +["'./~-]|\bgit +(?:-|[a-z]+-[a-z]+\b|(?:add|clone|commit|diff|log|merge|pull|push|show|status|switch|checkout|fetch|init)\b)|^ *[$>%] +\w+ .*$|쉘 명령|셸/gm,
  // The directory refused 1.6.2 for "code block" in the two READMEs of podori-egov.
  'code block': /^ *(?:```|~~~)/gm,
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
  // The directory refused 1.6.2 for "download, web address, or link" in the 5.x rules and did not name the text. No file that passed had these forms, so this is a guess.
  'text of the refused 5.x rules': /\b[\w-]+\.properties\b|\b\w+-com-\w+|(?<![\w.])@[a-z]\w*|\b\w+=(?:true|false)\b/gi,
  'document type': /\bDTDs?\b|<!DOCTYPE\b/g,
  'link that is not plain': /!\[|\]\([^)]*\s[^)]*\)|\]\(<|\]\[[^\]]*\]|^ *\[[^\]]+\]: |<(?:https?:|a[\s>]|img[\s>]|script|iframe)|\]\((?:javascript|data):/gim,
};

// An update is checked in every file, also in those that did not change: 1.6.0 was refused for five files that were the same in 1.5.4. So no file is an exception.
// The only address that stays is the author's in the manifest, because the directory also refuses an author that differs from the published version.
const author = '"author": {\n    "name": "VerifiedIdiot",\n    "url": "https://github.com/VerifiedIdiot"\n  }';
export function flagged(name, text) {
  if (name === '.claude-plugin/plugin.json') text = text.replace(author, match => match.replace(/https:[^"]+/, ''));
  const found = [];
  for (const [rule, pattern] of Object.entries(rules))
    for (const match of text.matchAll(pattern))
      found.push({ name, line: text.slice(0, match.index).split('\n').length, rule, text: match[0] });
  return found;
}
