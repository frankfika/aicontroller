import { ToolConfig } from './store';

export interface ServiceTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  config: Omit<ToolConfig, 'id'>;
  detectCommand?: string; // 用于检测服务是否已安装
  installGuide?: string; // 安装指南链接
}

export const SERVICE_TEMPLATES: ServiceTemplate[] = [
  {
    id: 'ollama',
    name: 'Ollama',
    description: 'Run large language models locally',
    icon: '🦙',
    config: {
      name: 'Ollama',
      command: 'ollama',
      args: ['serve'],
      cwd: undefined,
      env: {},
      webUrl: 'http://localhost:11434',
    },
    detectCommand: 'which ollama',
    installGuide: 'https://ollama.ai/download',
  },
  {
    id: 'openclaw',
    name: 'OpenClaw',
    description: 'Open-source Claude-compatible API server',
    icon: '🦀',
    config: {
      name: 'OpenClaw',
      command: 'openclaw',
      args: [],
      cwd: undefined,
      env: {},
      webUrl: 'http://localhost:8080',
    },
    detectCommand: 'which openclaw',
  },
  {
    id: 'csgclaw',
    name: 'CSGClaw',
    description: 'CSG Claude-compatible API gateway',
    icon: '🔧',
    config: {
      name: 'CSGClaw',
      command: 'csgclaw',
      args: ['start'],
      cwd: undefined,
      env: {},
      webUrl: 'http://localhost:8000',
    },
    detectCommand: 'which csgclaw',
  },
  {
    id: 'csghub-lite',
    name: 'CSGHub Lite',
    description: 'Lightweight model repository manager',
    icon: '📦',
    config: {
      name: 'CSGHub Lite',
      command: 'csghub-lite',
      args: ['serve'],
      cwd: undefined,
      env: {},
      webUrl: 'http://localhost:3000',
    },
    detectCommand: 'which csghub-lite',
  },
  {
    id: 'hermes',
    name: 'Hermes',
    description: 'AI model inference server',
    icon: '⚡',
    config: {
      name: 'Hermes',
      command: 'hermes',
      args: ['start'],
      cwd: undefined,
      env: {},
      webUrl: 'http://localhost:5000',
    },
    detectCommand: 'which hermes',
  },
  {
    id: 'lm-studio',
    name: 'LM Studio Server',
    description: 'LM Studio local inference server',
    icon: '🎨',
    config: {
      name: 'LM Studio Server',
      command: 'lms',
      args: ['server', 'start'],
      cwd: undefined,
      env: {},
      webUrl: 'http://localhost:1234',
    },
    detectCommand: 'which lms',
    installGuide: 'https://lmstudio.ai',
  },
  {
    id: 'llamacpp',
    name: 'llama.cpp Server',
    description: 'Efficient LLM inference in C++',
    icon: '🔨',
    config: {
      name: 'llama.cpp',
      command: 'llama-server',
      args: ['-m', 'models/model.gguf', '--port', '8080'],
      cwd: undefined,
      env: {},
      webUrl: 'http://localhost:8080',
    },
    detectCommand: 'which llama-server',
    installGuide: 'https://github.com/ggerganov/llama.cpp',
  },
  {
    id: 'vllm',
    name: 'vLLM',
    description: 'High-throughput LLM serving engine',
    icon: '🚀',
    config: {
      name: 'vLLM',
      command: 'python',
      args: ['-m', 'vllm.entrypoints.openai.api_server', '--model', 'meta-llama/Llama-3.2-1B'],
      cwd: undefined,
      env: {},
      webUrl: 'http://localhost:8000',
    },
    detectCommand: 'python -c "import vllm"',
    installGuide: 'https://docs.vllm.ai',
  },
  {
    id: 'text-generation-webui',
    name: 'Text Generation WebUI',
    description: 'Gradio web UI for LLMs',
    icon: '🌐',
    config: {
      name: 'Text Generation WebUI',
      command: 'python',
      args: ['server.py', '--listen'],
      cwd: undefined,
      env: {},
      webUrl: 'http://localhost:7860',
    },
    installGuide: 'https://github.com/oobabooga/text-generation-webui',
  },
  {
    id: 'custom',
    name: 'Custom Service',
    description: 'Configure a custom AI service',
    icon: '⚙️',
    config: {
      name: 'Custom Service',
      command: '',
      args: [],
      cwd: undefined,
      env: {},
      webUrl: undefined,
    },
  },
];

export function getTemplateById(id: string): ServiceTemplate | undefined {
  return SERVICE_TEMPLATES.find(t => t.id === id);
}

export function generateUniqueId(baseName: string, existingIds: string[]): string {
  let id = baseName.toLowerCase().replace(/\s+/g, '-');
  let counter = 1;

  while (existingIds.includes(id)) {
    id = `${baseName.toLowerCase().replace(/\s+/g, '-')}-${counter}`;
    counter++;
  }

  return id;
}
