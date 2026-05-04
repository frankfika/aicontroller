import fs from 'fs';
import path from 'path';
import os from 'os';

export interface ClaudeAlias {
  name: string;
  command: string;
  env: Record<string, string>;
  updatedAt: number;
}

export interface ClaudeAliasPublic {
  name: string;
  command: string;
  env: Record<string, string>;
  secretKeys: string[];
  updatedAt: number;
}

const SECRET_KEY_RE = /(key|token|secret|password)/i;

function maskSecret(value: string) {
  if (!value) return '';
  if (value.length <= 8) return '********';
  return `${value.slice(0, 3)}********${value.slice(-3)}`;
}

function isSecretKey(key: string) {
  return SECRET_KEY_RE.test(key);
}

function safeAliasName(name: string) {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
}

function shellQuote(value: string) {
  return `'${value.replace(/'/g, `'"'"'`)}'`;
}

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

export class AliasManager {
  private baseDir = path.join(os.homedir(), '.claude', 'ai-manager');
  private aliasJsonPath = path.join(this.baseDir, 'claude-aliases.json');
  private aliasZshPath = path.join(this.baseDir, 'claude-aliases.zsh');

  private loadFromDisk(): ClaudeAlias[] {
    if (!fs.existsSync(this.aliasJsonPath)) return [];
    const raw = fs.readFileSync(this.aliasJsonPath, 'utf-8');
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter((x) => x && typeof x.name === 'string')
      .map((x) => ({
        name: safeAliasName(x.name),
        command: typeof x.command === 'string' ? x.command : 'claude',
        env: x.env && typeof x.env === 'object' ? x.env : {},
        updatedAt: typeof x.updatedAt === 'number' ? x.updatedAt : Date.now(),
      }));
  }

  private saveToDisk(aliases: ClaudeAlias[]) {
    ensureDir(this.baseDir);
    fs.writeFileSync(this.aliasJsonPath, JSON.stringify(aliases, null, 2), { encoding: 'utf-8' });
    try {
      fs.chmodSync(this.aliasJsonPath, 0o600);
    } catch {
    }
  }

  private getLatestShellSnapshotPath(): string | null {
    const snapshotDir = path.join(os.homedir(), '.claude', 'shell-snapshots');
    if (!fs.existsSync(snapshotDir)) return null;

    const files = fs.readdirSync(snapshotDir)
      .filter((f) => f.startsWith('snapshot-zsh-') && f.endsWith('.sh'))
      .map((f) => ({
        file: f,
        fullPath: path.join(snapshotDir, f),
      }));
    if (files.length === 0) return null;

    let newest = files[0];
    let newestMtime = fs.statSync(newest.fullPath).mtimeMs;

    for (const f of files.slice(1)) {
      try {
        const mtime = fs.statSync(f.fullPath).mtimeMs;
        if (mtime > newestMtime) {
          newest = f;
          newestMtime = mtime;
        }
      } catch {
      }
    }

    return newest.fullPath;
  }

  private parseAliasesFromSnapshot(snapshotPath: string): ClaudeAlias[] {
    const content = fs.readFileSync(snapshotPath, 'utf-8');
    const lines = content.split('\n');
    const aliases: ClaudeAlias[] = [];

    for (let i = 0; i < lines.length; i++) {
      const header = lines[i].trimEnd();
      const m = header.match(/^([a-zA-Z0-9_-]+) \(\) \{$/);
      if (!m) continue;

      const name = safeAliasName(m[1]);
      const bodyLine = (lines[i + 1] || '').trim();
      if (!bodyLine.includes('command claude')) continue;

      const idx = bodyLine.indexOf(' command claude');
      if (idx === -1) continue;

      const envPart = bodyLine.slice(0, idx).trim();
      const cmdPart = bodyLine.slice(idx).trim();

      const env: Record<string, string> = {};
      const envRe = /([A-Z0-9_]+)="([^"]*)"/g;
      let match: RegExpExecArray | null = null;
      while ((match = envRe.exec(envPart))) {
        env[match[1]] = match[2];
      }

      let command = cmdPart.replace(/^command\s+/, '').trim();
      command = command.replace(/\s+"\$@"\s*$/, '').trim();

      if (!command.startsWith('claude')) {
        continue;
      }

      aliases.push({
        name,
        command,
        env,
        updatedAt: Date.now(),
      });
    }

    return aliases;
  }

  private ensureInitialized(): ClaudeAlias[] {
    const existing = this.loadFromDisk();
    if (existing.length > 0) return existing;

    const snapshotPath = this.getLatestShellSnapshotPath();
    if (!snapshotPath) return [];

    const parsed = this.parseAliasesFromSnapshot(snapshotPath);
    if (parsed.length > 0) {
      this.saveToDisk(parsed);
      this.generateZsh(parsed);
    }
    return parsed;
  }

  listPublic(): ClaudeAliasPublic[] {
    const aliases = this.ensureInitialized();
    return aliases.map((a) => {
      const envMasked: Record<string, string> = {};
      const secretKeys: string[] = [];
      for (const [k, v] of Object.entries(a.env || {})) {
        if (isSecretKey(k)) {
          envMasked[k] = maskSecret(v);
          secretKeys.push(k);
        } else {
          envMasked[k] = v;
        }
      }
      return {
        name: a.name,
        command: a.command,
        env: envMasked,
        secretKeys,
        updatedAt: a.updatedAt,
      };
    });
  }

  upsert(input: { name: string; command: string; env?: Record<string, string | null | undefined> }) {
    const name = safeAliasName(input.name);
    if (!name) {
      throw new Error('Invalid alias name');
    }

    const aliases = this.ensureInitialized();
    const index = aliases.findIndex((a) => a.name === name);
    const prev = index >= 0 ? aliases[index] : null;

    let command = (input.command || '').trim();
    if (!command) command = 'claude';
    if (!command.startsWith('claude')) command = `claude ${command}`;

    const env: Record<string, string> = { ...(prev?.env || {}) };
    for (const [k, v] of Object.entries(input.env || {})) {
      if (v === null || typeof v === 'undefined') continue;
      env[k] = String(v);
    }

    const next: ClaudeAlias = {
      name,
      command,
      env,
      updatedAt: Date.now(),
    };

    if (index >= 0) {
      aliases[index] = next;
    } else {
      aliases.push(next);
    }

    this.saveToDisk(aliases);
    this.generateZsh(aliases);
    return next;
  }

  remove(name: string) {
    const aliases = this.ensureInitialized();
    const safeName = safeAliasName(name);
    const next = aliases.filter((a) => a.name !== safeName);
    this.saveToDisk(next);
    this.generateZsh(next);
  }

  generateZsh(aliases?: ClaudeAlias[]) {
    const list = aliases || this.ensureInitialized();
    ensureDir(this.baseDir);

    const lines: string[] = [];
    lines.push('export AI_MANAGER_CLAUDE_ALIASES=1');
    for (const a of list) {
      if (!a.name) continue;

      const envParts = Object.entries(a.env || {})
        .filter(([k]) => !!k)
        .map(([k, v]) => `${k}=${shellQuote(String(v ?? ''))}`);

      const command = (a.command || 'claude').trim();
      const cmdWithArgs = command.endsWith('"$@"') || command.endsWith('$@') ? command : `${command} "$@"`;

      lines.push('');
      lines.push(`${a.name} () {`);
      lines.push(`\t${[...envParts, 'command', cmdWithArgs].join(' ')}`);
      lines.push('}');
    }

    fs.writeFileSync(this.aliasZshPath, `${lines.join('\n')}\n`, { encoding: 'utf-8' });
    try {
      fs.chmodSync(this.aliasZshPath, 0o600);
    } catch {
    }
  }

  getZshSourceLine() {
    return `source ${this.aliasZshPath}`;
  }
}

export const aliasManager = new AliasManager();

