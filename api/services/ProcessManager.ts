import { spawn, ChildProcess, execSync } from 'child_process';
import { Server, Socket } from 'socket.io';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import os from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface ToolConfig {
  id: string;
  name: string;
  command: string;
  args: string[];
  cwd?: string;
  env?: Record<string, string>;
  webUrl?: string; // e.g., http://localhost:8080 for web interface
}

export interface ProcessStatus {
  id: string;
  status: 'running' | 'stopped';
}

class ProcessManager {
  private processes: Map<string, ChildProcess> = new Map();
  private io: Server | null = null;
  private configs: ToolConfig[] = [];
  private configPath = path.join(__dirname, '../../tools-config.json');
  private lastComputedStatuses: Map<string, 'running' | 'stopped'> = new Map();

  constructor() {
    this.loadConfigs();
  }

  setIO(io: Server) {
    this.io = io;
  }

  loadConfigs() {
    try {
      if (fs.existsSync(this.configPath)) {
        const data = fs.readFileSync(this.configPath, 'utf8');
        this.configs = JSON.parse(data);
        this.configs = this.configs.map((c) => {
          if (c?.id === 'csgclaw' && typeof c.webUrl === 'string') {
            try {
              const u = new URL(c.webUrl);
              const token = u.searchParams.get('token');
              if (token === 'your_access_token' || (token && token.includes('*'))) {
                u.searchParams.delete('token');
                return { ...c, webUrl: u.toString() };
              }
            } catch {
            }
          }
          return c;
        });

        try {
          const detected = this.scanLocalTools();
          const existingIds = new Set(this.configs.map((c) => c.id));
          for (const d of detected) {
            if (!existingIds.has(d.id)) {
              this.configs.push(d);
            }
          }
          this.saveConfigs();
        } catch {
        }
      } else {
        this.configs = this.scanLocalTools();
        this.saveConfigs();
      }
    } catch (e) {
      console.error('Failed to load configs', e);
      this.configs = [];
    }
  }

  private findExecutable(name: string): string | null {
    try {
      return execSync(`which ${name}`).toString().trim();
    } catch {
      const home = os.homedir();
      const commonPaths = [
        path.join(home, '.local/bin', name),
        path.join(home, 'bin', name),
        `/opt/homebrew/bin/${name}`,
        `/usr/local/bin/${name}`
      ];
      for (const p of commonPaths) {
        if (fs.existsSync(p)) return p;
      }
      return null;
    }
  }

  private scanLocalTools(): ToolConfig[] {
    const configs: ToolConfig[] = [];
    
    // Scan OpenClaw
    const openclawPath = this.findExecutable('openclaw');
    if (openclawPath) {
      configs.push({
        id: 'openclaw',
        name: 'OpenClaw',
        command: openclawPath,
        args: ['gateway'],
        webUrl: 'http://127.0.0.1:18789/'
      });
    }

    // Scan CSG Claw
    const csgclawPath = this.findExecutable('csgclaw');
    if (csgclawPath) {
      let webUrl = 'http://127.0.0.1:18080/';
      try {
        const configPath = path.join(os.homedir(), '.csgclaw/config.toml');
        if (fs.existsSync(configPath)) {
          const content = fs.readFileSync(configPath, 'utf-8');
          const tokenMatch = content.match(/access_token\s*=\s*"([^"]+)"/);
          const addrMatch = content.match(/listen_addr\s*=\s*"([^"]+)"/);
          
          let host = '127.0.0.1:18080';
          if (addrMatch && addrMatch[1]) {
            const port = addrMatch[1].split(':').pop();
            if (port) {
              host = `127.0.0.1:${port}`;
            }
          }

          const token = tokenMatch?.[1]?.trim();
          const isRealToken = !!token && token !== 'your_access_token' && !token.includes('*');
          webUrl = isRealToken ? `http://${host}/?token=${token}` : `http://${host}/`;
        }
      } catch (e) {
        console.error('Failed to parse csgclaw config', e);
      }

      configs.push({
        id: 'csgclaw',
        name: 'CSG Claw',
        command: csgclawPath,
        args: ['serve'],
        webUrl
      });
    }

    // Scan CSGHub Lite
    const csghubLitePath = this.findExecutable('csghub-lite');
    if (csghubLitePath) {
      configs.push({
        id: 'csghub-lite',
        name: 'CSGHub Lite',
        command: csghubLitePath,
        args: ['serve'],
        webUrl: 'http://127.0.0.1:11435/'
      });
    }

    // Scan Ollama
    const ollamaPath = this.findExecutable('ollama');
    if (ollamaPath) {
      configs.push({
        id: 'ollama',
        name: 'Ollama',
        command: ollamaPath,
        args: ['serve'],
        webUrl: 'http://127.0.0.1:11434/'
      });
    }

    const hermesPath = this.findExecutable('hermes');
    if (hermesPath) {
      configs.push({
        id: 'hermes',
        name: 'Hermes Agent',
        command: hermesPath,
        args: ['dashboard', '--no-open', '--host', '127.0.0.1', '--port', '9119'],
        webUrl: 'http://127.0.0.1:9119/'
      });
    }

    return configs;
  }

  private async fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { signal: controller.signal, redirect: 'follow' });
    } finally {
      clearTimeout(t);
    }
  }

  private getHealthUrl(config: ToolConfig): string | null {
    if (!config.webUrl) return null;

    let u: URL;
    try {
      u = new URL(config.webUrl);
    } catch {
      return null;
    }

    if (config.id === 'openclaw') {
      u.pathname = '/health';
      u.search = '';
      return u.toString();
    }

    if (config.id === 'csgclaw') {
      u.pathname = '/healthz';
      u.search = '';
      return u.toString();
    }

    if (config.id === 'ollama') {
      u.pathname = '/api/version';
      u.search = '';
      return u.toString();
    }

    u.pathname = '/';
    return u.toString();
  }

  private async isHealthy(config: ToolConfig): Promise<boolean> {
    const healthUrl = this.getHealthUrl(config);
    if (!healthUrl) return false;

    try {
      const res = await this.fetchWithTimeout(healthUrl, 1500);
      return res.ok;
    } catch {
      return false;
    }
  }

  async computeStatuses(): Promise<ProcessStatus[]> {
    const results = await Promise.all(
      this.configs.map(async (c) => {
        const managedRunning = this.processes.has(c.id);
        if (managedRunning) {
          return { id: c.id, status: 'running' as const };
        }

        const healthy = await this.isHealthy(c);
        return { id: c.id, status: healthy ? ('running' as const) : ('stopped' as const) };
      }),
    );

    return results;
  }

  async refreshStatusesAndBroadcast() {
    const statuses = await this.computeStatuses();
    for (const s of statuses) {
      const prev = this.lastComputedStatuses.get(s.id);
      if (prev !== s.status) {
        this.lastComputedStatuses.set(s.id, s.status);
        this.broadcastStatus(s.id, s.status);
      }
    }
    return statuses;
  }

  saveConfigs() {
    fs.writeFileSync(this.configPath, JSON.stringify(this.configs, null, 2));
  }

  getConfigs() {
    return this.configs;
  }

  updateConfig(config: ToolConfig) {
    const index = this.configs.findIndex(c => c.id === config.id);
    if (index >= 0) {
      this.configs[index] = config;
    } else {
      this.configs.push(config);
    }
    this.saveConfigs();
  }

  deleteConfig(id: string) {
    this.configs = this.configs.filter(c => c.id !== id);
    this.saveConfigs();
  }

  startProcess(id: string) {
    if (this.processes.has(id)) {
      return { success: false, message: 'Process already running' };
    }

    const config = this.configs.find(c => c.id === id);
    if (!config) {
      return { success: false, message: 'Config not found' };
    }

    try {
      const childEnv = { ...process.env, ...config.env };
      const child = spawn(config.command, config.args || [], {
        cwd: config.cwd || process.cwd(),
        env: childEnv,
      });

      this.processes.set(id, child);
      this.broadcastStatus(id, 'running');

      child.stdout?.on('data', (data) => {
        const text = data.toString();
        console.log(`[${id} stdout]: ${text}`);
        this.io?.emit('log', { id, text, type: 'stdout' });
      });

      child.stderr?.on('data', (data) => {
        const text = data.toString();
        console.error(`[${id} stderr]: ${text}`);
        this.io?.emit('log', { id, text, type: 'stderr' });
      });

      child.on('close', (code) => {
        console.log(`[${id}] exited with code ${code}`);
        this.processes.delete(id);
        this.broadcastStatus(id, 'stopped');
        this.io?.emit('log', { id, text: `\n[Process exited with code ${code}]\n`, type: 'system' });
      });

      child.on('error', (err) => {
        console.error(`[${id}] error:`, err);
        this.processes.delete(id);
        this.broadcastStatus(id, 'stopped');
        this.io?.emit('log', { id, text: `\n[Process error: ${err.message}]\n`, type: 'system' });
      });

      return { success: true };
    } catch (e: any) {
      return { success: false, message: e.message };
    }
  }

  stopProcess(id: string) {
    const child = this.processes.get(id);
    if (!child) {
      return { success: false, message: 'Process not running' };
    }

    child.kill('SIGTERM');
    return { success: true };
  }

  getStatus(id: string): ProcessStatus {
    return {
      id,
      status: this.processes.has(id) ? 'running' : 'stopped'
    };
  }

  getAllStatuses(): ProcessStatus[] {
    return this.configs.map(c => this.getStatus(c.id));
  }

  broadcastStatus(id: string, status: 'running' | 'stopped') {
    this.io?.emit('status', { id, status });
  }
}

export const processManager = new ProcessManager();

export function setupSocketIO(io: Server) {
  processManager.setIO(io);

  io.on('connection', (socket: Socket) => {
    console.log('Client connected:', socket.id);

    processManager
      .computeStatuses()
      .then((statuses) => {
        socket.emit('initial_statuses', statuses);
        statuses.forEach((s) => processManager.broadcastStatus(s.id, s.status));
      })
      .catch(() => {
        socket.emit('initial_statuses', processManager.getAllStatuses());
      });

    const interval = setInterval(() => {
      processManager.refreshStatusesAndBroadcast().catch(() => {
      });
    }, 5000);

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
      clearInterval(interval);
    });
  });
}
