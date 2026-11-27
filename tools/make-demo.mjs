// Builds a believable, fully made-up scan for marketing screenshots: starts from the app's test-fixture scan
// (so every field the UI expects exists) and fills in realistic sizes, projects, chats and processes.
// Nothing here comes from a real Mac. Usage: node tools/make-demo.mjs <fixture demo.js> <out demo.js>
import fs from 'node:fs';
const [, , src, out] = process.argv;
const S = JSON.parse(fs.readFileSync(src, 'utf8').replace(/^window\.SCAN = /, '').replace(/;\s*$/, ''));
const H = '/Users/you', GB = 1e9, MB = 1e6;
const del = (p) => ({ kind: 'delete', paths: [p] }), trash = (p) => ({ kind: 'trash', paths: [p] });
const item = (id, name, group, path, bytes, level, note, action) => ({ id, name, group, path: path.replace(H, '~'), bytes, level, note, action, cmd: action.kind === 'delete' ? `rm -rf '${path}'` : `mv '${path}' ~/.Trash/` });

S.scannedAt = new Date().toISOString();
S.disk = { total: 494 * GB, used: 431 * GB, free: 63 * GB };
S.memory = { total: 16 * GB, swapTotal: 8 * GB, swapUsed: 5.9 * GB, freePct: 31 };
S.caches = [
  { ...item('cache-claude-projects', 'Claude Code chat history', 'Claude', `${H}/.claude/projects`, 12.4 * GB, 'caution', 'Chats older than 7 days. Keeps Claude\'s memory and this week\'s chats.', { kind: 'prune', dir: `${H}/.claude/projects`, days: 7 }), cmd: "find ~/.claude/projects -type f -mtime +7 -not -path '*/memory/*' -delete" },
  { ...item('cache-claude-old', 'Claude Code chats older than 30 days', 'Claude', `${H}/.claude/projects`, 4.1 * GB, 'safe', 'Old enough that most people never reopen them. Keeps memory files.', { kind: 'prune', dir: `${H}/.claude/projects`, days: 30 }), subsetOf: 'cache-claude-projects' },
  item('cache-codex-sessions', 'Codex sessions', 'Codex', `${H}/.codex/sessions`, 2.2 * GB, 'caution', 'Codex CLI session logs.', { kind: 'prune', dir: `${H}/.codex/sessions`, days: 7 }),
  item('cache-hf', 'Hugging Face models', 'Models', `${H}/.cache/huggingface`, 8.2 * GB, 'caution', 'Downloaded models. Downloaded again if a tool needs them.', trash(`${H}/.cache/huggingface`)),
  item('cache-ollama', 'Ollama models you no longer use', 'Models', `${H}/.ollama/models`, 6.1 * GB, 'caution', 'Local LLM weights.', trash(`${H}/.ollama/models`)),
  item('cache-npm', 'npm cache', 'Packages', `${H}/.npm/_cacache`, 3.1 * GB, 'safe', 'Downloaded packages. Fetched again when needed.', { kind: 'tool', bin: 'npm', args: ['cache', 'clean', '--force'] }),
  item('cache-pnpm', 'pnpm store', 'Packages', `${H}/Library/pnpm/store`, 2.4 * GB, 'safe', 'Shared package store.', { kind: 'tool', bin: 'pnpm', args: ['store', 'prune'] }),
  item('cache-uv', 'uv cache', 'Packages', `${H}/.cache/uv`, 1.7 * GB, 'safe', 'Python packages.', { kind: 'tool', bin: 'uv', args: ['cache', 'clean'] }),
  item('cache-playwright', 'Playwright browsers', 'Testing', `${H}/Library/Caches/ms-playwright`, 1.4 * GB, 'safe', 'Test browsers. Installed again when tests need them.', del(`${H}/Library/Caches/ms-playwright`)),
  item('cache-gradle', 'Gradle caches', 'Build', `${H}/.gradle/caches`, 1.2 * GB, 'safe', 'Build caches.', del(`${H}/.gradle/caches`)),
];
S.caches = S.caches.map((c) => (c.cmd ? c : { ...c }));
S.mac = [
  item('mac-simcache', 'Simulator caches', 'Xcode', `${H}/Library/Developer/CoreSimulator/Caches`, 2.6 * GB, 'safe', 'Rebuilt by the simulator.', del(`${H}/Library/Developer/CoreSimulator/Caches`)),
  item('mac-derived', 'Xcode build data', 'Xcode', `${H}/Library/Developer/Xcode/DerivedData`, 4.8 * GB, 'safe', 'Rebuilt on the next build.', del(`${H}/Library/Developer/Xcode/DerivedData`)),
  item('mac-logs', 'App logs', 'Logs', `${H}/Library/Logs`, 420 * MB, 'safe', 'Diagnostic logs apps write.', del(`${H}/Library/Logs`)),
];
const P = [['marketing-site', 'node_modules', 1.3], ['api-server', 'node_modules', 0.9], ['ml-notebook', '.venv', 2.1], ['mobile-app', 'node_modules', 1.6], ['rust-cli', 'target', 3.4], ['dashboard', '.next', 0.6], ['old-prototype', 'node_modules', 0.8]];
S.projects = P.map(([proj, kind, gb], i) => ({ id: `proj-${H}/code/${proj}/${kind}`, project: proj, name: `${proj} · ${kind}`, group: 'Projects', path: `~/code/${proj}`, kind, bytes: gb * GB, mtime: Date.now() - (i + 2) * 9 * 864e5,
  level: kind === '.venv' || i < 2 ? 'caution' : 'safe', action: (kind === '.venv' || i < 2 ? trash : del)(`${H}/code/${proj}/${kind}`), cmd: `rm -rf ~/code/${proj}/${kind}` }));
S.docker = { installed: true, running: true, engine: 'Docker Desktop', containers: [
  { id: 'docker-c-1', name: 'postgres-dev', image: 'postgres:16', state: 'running', status: 'Up 3 days', size: '64MB', action: { kind: 'tool', bin: 'docker', args: ['rm', '-f', '1'] }, cmd: 'docker rm -f 1' },
  { id: 'docker-c-2', name: 'redis', image: 'redis:7', state: 'running', status: 'Up 3 days', size: '12MB', action: { kind: 'tool', bin: 'docker', args: ['rm', '-f', '2'] }, cmd: 'docker rm -f 2' },
  { id: 'docker-c-3', name: 'old-api', image: 'api:old', state: 'exited', status: 'Exited 3 weeks ago', size: '210MB', action: { kind: 'tool', bin: 'docker', args: ['rm', '-f', '3'] }, cmd: 'docker rm -f 3' }],
  images: [{ id: 'docker-i-1', name: 'api:old', size: '1.8GB', created: '5 weeks ago', action: { kind: 'tool', bin: 'docker', args: ['rmi', '1'] }, cmd: 'docker rmi 1' }],
  volumes: [{ id: 'docker-v-1', name: 'old-api_data', bytes: 3.2 * GB, links: 0, driver: 'local', action: { kind: 'tool', bin: 'docker', args: ['volume', 'rm', 'old-api_data'] }, cmd: 'docker volume rm old-api_data' }],
  df: [{ Type: 'Images', TotalCount: '9', Active: '3', Size: '6.2GB', Reclaimable: '1.8GB (29%)' }, { Type: 'Containers', TotalCount: '3', Active: '2', Size: '286MB', Reclaimable: '210MB (73%)' }, { Type: 'Local Volumes', TotalCount: '4', Active: '2', Size: '5.1GB', Reclaimable: '3.2GB (62%)' }, { Type: 'Build Cache', TotalCount: '41', Active: '0', Size: '2.4GB', Reclaimable: '2.4GB' }],
  quick: [['prune', 'system prune -f', 'Remove stopped containers, unused networks, dangling images', 'caution'], ['builder', 'builder prune -f', 'Clear build cache', 'safe'], ['images', 'image prune -a -f', 'Remove every image not used by a container', 'caution'], ['volumes', 'volume prune -f', 'Remove unused volumes (their data goes too)', 'caution']]
    .map(([id, args, name, level]) => ({ id: 'docker-quick-' + id, name, level, action: { kind: 'tool', bin: 'docker', args: args.split(' ') }, cmd: 'docker ' + args })) };
const now = new Date(); const lstart = now.toUTCString().replace(/^(\w{3}), (\d+) (\w{3}) (\d{4}) ([\d:]+).*/, '$1 $3 $2 $5 $4');
const proc = (pid, kind, rss, up, cmd, extra = {}) => ({ id: 'proc-' + pid, pid, ppid: 1000, kind, rss: rss * MB, uptime: up, cmd, kill: `kill ${pid}`, action: { kind: 'kill', pid, started: lstart }, ...extra });
// every process says which AI tool session started it (open, or closed = a leftover), like a real scan does
const ses = (tool, id, alive, owner, title) => ({ tool, ...(id ? { id } : {}), alive, ...(owner ? { owner } : {}), ...(title ? { title } : {}) });
const S1 = ses('Claude Code', '7c1e0f52-4b1a-4d0e-9a51-1f2b3c4d5e01', true, 4101, 'Refactor checkout flow');
const S9 = ses('Claude Code', '0b7d6e21-91c4-4f2a-8e3b-6a5c4d3e2f19', false, 3901, 'Try the new pricing page');
const C7 = ses('Codex', '0199a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a57', false, 3801);
const UNK = ses('unknown tool', '', false);
S.processes = [
  proc(4101, 'Claude', 412, '02:14:09', 'claude --resume', { task: 'Refactor checkout flow', cwd: '~/code/shop' }),
  proc(4102, 'Claude', 356, '05:41:30', 'claude', { task: 'Fix flaky auth tests', cwd: '~/code/api-server' }),
  proc(4103, 'Codex', 288, '01:02:44', 'codex', { task: 'Write API docs', cwd: '~/code/docs' }),
  proc(4201, 'MCP', 46, '02:14:01', 'node github-mcp', { chat: 'Refactor checkout flow', session: S1, cwd: '~/code/shop' }),
  proc(4301, 'Vite', 92, '02:10:00', 'node shop/node_modules/.bin/vite', { chat: 'Refactor checkout flow', session: S1, cwd: '~/code/shop', ports: [5173] }),
  proc(4202, 'MCP', 38, '05:41:20', 'node browser-mcp', { chat: 'Fix flaky auth tests', session: ses('Claude Code', '3f9a2c71-5d84-4b6e-a1c0-7e2d9b8f6a33', true, 4102, 'Fix flaky auth tests'), cwd: '~/code/api-server' }),
  proc(4701, 'Python server', 64, '01:00:10', 'python3 -m http.server 8000', { chat: 'Write API docs', session: ses('Codex', '', true, 4103), cwd: '~/code/docs', ports: [8000] }),
  proc(4501, 'Next.js', 412, '23-02:10:00', 'node dashboard/node_modules/.bin/next dev', { session: S9, cwd: '~/code/dashboard', ports: [3000], leftover: true }),
  proc(4502, 'Browser bot', 538, '23-01:40:00', '~/Library/Caches/ms-playwright/chromium-1140/chrome-mac/Chromium.app/Contents/MacOS/Chromium --headless', { session: S9, cwd: '~/code/dashboard', leftover: true }),
  proc(4503, 'SSH tunnel', 9, '23-01:00:00', 'ssh -N -L 5432:localhost:5432 db.example.test', { session: S9, cwd: '~/code/dashboard', ports: [5432], leftover: true }),
  proc(4504, 'Watcher', 2, '23-00:50:00', 'tail -f logs/dev.log', { session: S9, cwd: '~/code/dashboard', leftover: true }),
  proc(4601, 'Dev server', 210, '11-04:00:00', 'npm run dev', { session: C7, cwd: '~/code/blog', ports: [4321], leftover: true }),
  proc(4401, 'Vitest', 180, '6-01:00:00', 'node api-server/node_modules/vitest/vitest.mjs', { session: UNK, cwd: '~/code/api-server', leftover: true }),
];
const lo = (key, s, pids, name, note) => { const list = S.processes.filter((p) => pids.includes(p.pid)), ports = list.flatMap((p) => p.ports || []);
  return { id: 'left-' + key, kind: s.tool === 'unknown tool' ? list[0].kind : 'Session', tool: s.tool, count: list.length, rss: list.reduce((t, p) => t + p.rss, 0), group: 'Running', level: ports.length ? 'caution' : 'safe', session: s, ...(ports.length ? { ports } : {}),
    name, note, procs: list.map((p) => ({ pid: p.pid, kind: p.kind, rss: p.rss, uptime: p.uptime, ...(p.ports ? { ports: p.ports } : {}), cmd: p.cmd })), action: list.map((p) => p.action), cmd: 'kill ' + pids.join(' ') }; };
S.leftovers = [
  lo('s-9', S9, [4501, 4502, 4503, 4504], '4 leftover processes from Claude Code’s closed chat “Try the new pricing page”', 'The Claude Code session that started these has ended. Still holds port :3000 :5432: stop them unless you still use them in the browser.'),
  lo('s-c7', C7, [4601], '1 leftover process from a closed Codex session 0199a1b2', 'The Codex session that started it has ended. Still holds port :4321: stop it unless you still use it in the browser.'),
  lo('unknown-api', UNK, [4401], '1 leftover Vitest process in ~/code/api-server (unknown tool)', 'Its parent process has exited; no AI tool marker says which tool started it. Nothing is using it.'),
];
S.ports = [[3000, 4501, 'node'], [4321, 4601, 'node'], [5173, 4301, 'node'], [5432, 4503, 'ssh'], [8000, 4701, 'Python']].map(([port, pid, name]) => ({ port, pid, name, cmd: S.processes.find((p) => p.pid === pid).cmd, action: { kind: 'kill', pid, started: lstart } }));
S.hidden = [
  item('vm-docker', 'Docker Desktop disk', 'VM Disks', `${H}/Library/Containers/com.docker.docker/Data/vms`, 18.4 * GB, 'caution', 'Docker\'s virtual disk. Clean images and volumes first.', trash(`${H}/Library/Containers/com.docker.docker/Data/vms/0`)),
  { ...item('wt-1', 'feature-login · worktree of api-server', 'Agent Worktrees', `${H}/code/api-server-wt/feature-login`, 640 * MB, 'caution', 'Last changed 41 days ago. git removes it only if nothing is uncommitted.', { kind: 'tool', bin: 'git', args: ['worktree', 'remove'] }), lastUsed: 41 },
];
S.system = [];

// ---------- AI add-ons, apps and tools (all invented names) ----------
const rm = (p) => ({ remove: { kind: 'trash', paths: [p] }, removeCmd: `mv '${p}' ~/.Trash/`, reveal: { kind: 'reveal', path: p } });
const flag = (level, text) => ({ level, text });
const skill = (name, harness, description, level, flags = [], scripts = []) => ({ id: `skill:${harness}:Personal:${name}`, kind: 'skill', name, harness, source: harness === 'agents' ? 'Shared' : 'Personal', description,
  path: `~/${harness === 'codex' ? '.codex' : harness === 'agents' ? '.agents' : '.claude'}/skills/${name}`, files: 3 + scripts.length, scripts, flags, level, text: `---\nname: ${name}\ndescription: ${description}\n---\n`,
  ...rm(`${H}/${harness === 'codex' ? '.codex' : harness === 'agents' ? '.agents' : '.claude'}/skills/${name}`) });
S.ai.skills = [
  skill('shell-runner', 'claude-code', 'Runs shell commands for you and installs missing tools.', 'risky', [flag('risky', 'Its scripts use powerful commands (deleting files, sudo, eval or running downloaded code)'), flag('review', 'Its scripts reach the internet')], ['scripts/run.sh']),
  skill('browser-automation', 'claude-code', 'Opens websites, fills forms and takes screenshots.', 'review', [flag('review', 'Tells the AI to download things from the internet')], ['scripts/open.js']),
  skill('deploy-helper', 'claude-code', 'Builds and deploys your app to staging.', 'review', [flag('review', 'Mentions powerful commands (delete, sudo, eval). Read what it tells the AI to do.')], ['scripts/deploy.sh']),
  skill('frontend-design', 'claude-code', 'Designs polished UI components and pages.', 'ok'),
  skill('code-review', 'claude-code', 'Reviews a diff for bugs and style.', 'ok'),
  skill('test-writer', 'claude-code', 'Writes unit tests for the code you point at.', 'ok'),
  skill('db-migrations', 'claude-code', 'Plans and writes database migrations.', 'ok'),
  skill('commit-messages', 'codex', 'Writes clear commit messages from your staged changes.', 'ok'),
  skill('docs-writer', 'codex', 'Turns code into readable docs.', 'ok'),
  skill('security-audit', 'agents', 'Checks a repo for common security mistakes.', 'ok'),
  skill('pdf-tools', 'agents', 'Reads, fills and merges PDFs.', 'ok'),
  skill('data-viz', 'agents', 'Makes charts from CSV and JSON.', 'ok'),
];
const mcp = (name, harness, target, type, level, flags = [], env = []) => ({ id: `mcp:${harness}:All projects:${name}`, kind: 'mcp', name, harness, source: 'All projects', type, target, env, headers: [], auth: env.length ? 'byok' : 'none', disabled: false, flags, level,
  ...rm(`${H}/.claude.json`), removeCmd: `claude mcp remove ${name}` });
S.ai.mcp = [
  mcp('github', 'claude-code', 'npx -y @modelcontextprotocol/server-github', 'stdio', 'review', [flag('review', 'Downloads the newest version every time it starts (version not pinned)')], ['GITHUB_TOKEN']),
  mcp('postgres', 'claude-code', 'npx -y @modelcontextprotocol/server-postgres', 'stdio', 'risky', [flag('risky', 'Your database password is saved as plain text in the config file')], ['DATABASE_URL']),
  mcp('filesystem', 'claude-code', 'npx -y @modelcontextprotocol/server-filesystem@1.2.0 ~/code', 'stdio', 'ok'),
  mcp('browser', 'claude-code', 'npx -y @playwright/mcp@0.0.40', 'stdio', 'ok'),
  mcp('linear', 'claude-code', 'https://mcp.linear.app/sse', 'http', 'ok'),
  mcp('sentry', 'codex', 'https://mcp.sentry.dev/mcp', 'http', 'ok'),
  mcp('docs-search', 'codex', 'http://localhost:8787/mcp', 'http', 'review', [flag('review', 'Talks over plain http (not encrypted)')]),
  mcp('figma', 'cursor', 'https://mcp.figma.com/mcp', 'http', 'ok'),
];
const plugin = (name, description, level, parts, flags = []) => ({ id: `plugin:community:${name}`, kind: 'plugin', name, harness: 'claude-code', source: 'community', description, version: '1.4.0', author: 'Community', enabled: true,
  path: `~/.claude/plugins/cache/community/${name}/1.4.0`, parts, flags, level, ...rm(`${H}/.claude/plugins/cache/community/${name}`) });
S.ai.plugins = [
  plugin('auto-format', 'Formats files after every edit.', 'review', { skills: 0, commands: 1, agents: 0, hooks: true, mcp: 0 }, [flag('review', 'Has hooks: runs its own commands automatically when Claude Code starts or uses tools')]),
  plugin('pr-toolkit', 'Commands and agents for pull requests.', 'ok', { skills: 2, commands: 4, agents: 2, hooks: false, mcp: 0 }),
  plugin('design-system', 'Your team\'s components as skills.', 'ok', { skills: 6, commands: 0, agents: 0, hooks: false, mcp: 0 }),
];
const md = (kind, name, description) => ({ name, description, path: `~/.claude/${kind}s/${name}.md`, text: `---\nname: ${name}\ndescription: ${description}\n---\n`, id: `${kind === 'command' ? 'cmd' : kind}:${name}`, kind, harness: 'claude-code', flags: [], level: 'ok', ...rm(`${H}/.claude/${kind}s/${name}.md`) });
S.ai.agents = [md('agent', 'reviewer', 'Reviews code before you merge.'), md('agent', 'planner', 'Breaks a feature into steps.'), md('agent', 'debugger', 'Finds the root cause of a bug.'), md('agent', 'tester', 'Writes and runs tests.')];
S.ai.commands = [md('command', 'ship', 'Run tests, commit and open a PR.'), md('command', 'standup', 'Summarise yesterday\'s work.'), md('command', 'tidy', 'Clean up imports and dead code.')];
const count = (id) => [...S.ai.skills, ...S.ai.mcp, ...S.ai.plugins, ...S.ai.agents, ...S.ai.commands].filter((x) => x.harness === id).length;
S.ai.harnesses = [
  { id: 'claude-code', name: 'Claude Code', emoji: '✳️', installed: true, auth: { kind: 'subscription', note: 'Signed in with a Claude plan (Pro/Max/Team).' } },
  { id: 'claude-desktop', name: 'Claude Desktop', emoji: '✳️', installed: true, auth: { kind: 'subscription', note: 'Uses your claude.ai account.' } },
  { id: 'codex', name: 'Codex', emoji: '◎', installed: true, auth: { kind: 'subscription', note: 'Signed in with ChatGPT (Plus/Pro/Team).' } },
  { id: 'cursor', name: 'Cursor', emoji: '▲', installed: true, auth: { kind: 'subscription', note: 'Cursor Pro.' } },
  { id: 'gemini', name: 'Gemini CLI', emoji: '✦', installed: true, auth: { kind: 'byok', note: 'Uses your Gemini API key.' } },
  { id: 'agents', name: 'Shared skills', emoji: '◆', installed: true, auth: { kind: 'unknown', note: '' } },
].map((h) => ({ ...h, items: count(h.id) }));
S.ai.clis = ['Claude Code', 'Codex CLI', 'Gemini CLI', 'Ollama', 'Docker', 'uv', 'pnpm', 'Bun'];
S.caches.push(item('cache-gemini', 'Gemini CLI history', 'Gemini', `${H}/.gemini/tmp`, 640 * MB, 'safe', 'Temporary chat files.', del(`${H}/.gemini/tmp`)),
  item('cache-cursor', 'Cursor cache', 'Cursor', `${H}/Library/Application Support/Cursor/Cache`, 1.1 * GB, 'safe', 'Editor web cache. Rebuilt by Cursor.', del(`${H}/Library/Application Support/Cursor/Cache`)));

// ---------- Privacy: who the AI apps talk to right now ----------
const conn = (cmd, pid, ip) => `${cmd.padEnd(26)} ${pid} you   22u  IPv4 0x1      0t0  TCP 192.168.1.20:5${pid % 1000}->${ip}:443 (ESTABLISHED)`;
S.privacy.conns = ['COMMAND                    PID USER   FD   TYPE DEVICE SIZE/OFF NODE NAME',
  ...[4101, 4102].flatMap((p) => [conn('claude', p, '160.79.104.10'), conn('claude', p, '160.79.104.10'), conn('claude', p, '34.149.66.165')]),
  conn('codex', 4103, '104.18.33.45'), conn('codex', 4103, '104.18.33.45'), conn('Cursor\\x20Helper', 5120, '52.20.17.2'), conn('node', 4201, '140.82.112.3')].join('\n');
S.privacy.owners = {
  '160.79.104.10': [{ host: 'api.anthropic.com', company: 'Anthropic', what: 'chats, sign-in and updates', kind: 'chat' }],
  '34.149.66.165': [{ host: 'statsig.anthropic.com', company: 'Statsig', what: 'usage stats', kind: 'stats' }],
  '104.18.33.45': [{ host: 'api.openai.com', company: 'OpenAI', what: 'chats and sign-in', kind: 'chat' }],
  '52.20.17.2': [{ host: 'api2.cursor.sh', company: 'Cursor', what: 'completions and chat', kind: 'chat' }],
  '140.82.112.3': [{ host: 'api.github.com', company: 'GitHub', what: 'the github MCP server', kind: 'other' }],
};

// ---------- Startup items, more Mac junk, hidden space and system ----------
const su = (label, name, scope, program, extra = {}) => ({ id: 'start-' + label, label, name, scope, managed: false, program, missing: false, runAtLoad: true, keepAlive: false, path: `${scope === 'you' ? '~' : ''}/Library/Launch${scope === 'system' ? 'Daemons' : 'Agents'}/${label}.plist`,
  action: scope === 'you' ? { kind: 'startup', path: `${H}/Library/LaunchAgents/${label}.plist` } : { kind: 'admin', task: 'startup', path: `/Library/LaunchAgents/${label}.plist` }, cmd: `launchctl bootout … ${label}`, ...extra });
S.startup = [
  su('com.ollama.ollama', 'Ollama', 'you', '/Applications/Ollama.app/Contents/MacOS/Ollama', { keepAlive: true }),
  su('com.docker.helper', 'Docker Helper', 'you', '/Applications/Docker.app/Contents/MacOS/com.docker.helper'),
  su('com.google.keystone.agent', 'Google Updater', 'all', '/Library/Google/GoogleSoftwareUpdate/GoogleSoftwareUpdateAgent'),
  su('us.zoom.updater', 'Zoom Updater', 'all', '/Library/Application Support/zoom.us/ZoomUpdater', { missing: true }),
  { ...su('com.cisco.anyconnect.vpnagentd', 'Company VPN (Cisco)', 'system', '/opt/cisco/anyconnect/bin/vpnagentd', { keepAlive: true }), managed: true, action: null },
];
S.mac.push(
  item('mac-olddl', '38 downloads older than a year', 'Large Files', `${H}/Downloads`, 5.6 * GB, 'caution', 'Check them in Finder before removing. They go to the Trash.', trash(`${H}/Downloads/old`)),
  item('mac-backups', 'iPhone & iPad backups', 'Backups', `${H}/Library/Application Support/MobileSync/Backup`, 9.3 * GB, 'caution', 'Old device backups. Make sure you have a newer one first.', trash(`${H}/Library/Application Support/MobileSync/Backup/old`)),
  item('mac-mail', 'Mail attachments you opened', 'Mail', `${H}/Library/Containers/com.apple.mail/Data/Library/Mail Downloads`, 780 * MB, 'safe', 'Copies saved when you opened attachments.', del(`${H}/Library/Containers/com.apple.mail/Data/Library/Mail Downloads`)),
  item('mac-cache-slack', 'Slack cache', 'App Caches', `${H}/Library/Caches/com.tinyspeck.slackmacgap`, 1.2 * GB, 'safe', 'Rebuilt by the app when needed.', del(`${H}/Library/Caches/com.tinyspeck.slackmacgap`)));
S.hidden.push(
  { ...item('db-mysql-shop_dev', 'MySQL · shop_dev', 'Local Databases', '/opt/homebrew/var/mysql/shop_dev', 2.3 * GB, 'caution', 'A database on this Mac, dropped through MySQL. Permanent.', { kind: 'tool', bin: 'mysql', args: ['-u', 'root', '-e', 'DROP DATABASE `shop_dev`'] }), cmd: 'mysql -u root -e "DROP DATABASE `shop_dev`"', lastUsed: 64 },
  item('xcache-torch', 'torch (in ~/.cache)', 'Other Caches', `${H}/.cache/torch`, 3.1 * GB, 'caution', 'A tool keeps data here. Usually rebuildable. Goes to the Trash.', trash(`${H}/.cache/torch`)));
S.system = [
  { id: 'sys-library-caches', group: 'System Caches', name: 'System app caches', path: '/Library/Caches', bytes: 1.4 * GB, level: 'safe', note: 'Caches apps keep for every user. Apple’s own are left alone.', action: { kind: 'admin', task: 'library-caches' }, cmd: 'sudo find /Library/Caches …' },
  { id: 'sys-var-log', group: 'System Logs', name: 'Old system log archives', path: '/private/var/log', bytes: 310 * MB, level: 'safe', note: 'Rotated (finished) log files. Live logs are left alone.', action: { kind: 'admin', task: 'var-log' }, cmd: 'sudo find /private/var/log …' },
];
fs.writeFileSync(out, 'window.SCAN = ' + JSON.stringify(S) + ';');
console.log('demo scan written:', out);
