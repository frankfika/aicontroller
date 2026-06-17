/**
 * Error diagnosis and user-friendly suggestions
 */

export interface ErrorDiagnosis {
  type: 'command_not_found' | 'port_occupied' | 'permission_denied' | 'timeout' | 'unknown';
  title: string;
  message: string;
  suggestions: string[];
  actions?: ErrorAction[];
}

export interface ErrorAction {
  label: string;
  type: 'copy' | 'open_url' | 'execute';
  payload: string;
}

/**
 * Analyze error message and provide actionable suggestions
 */
export function diagnoseError(error: string, serviceName?: string): ErrorDiagnosis {
  const errorLower = error.toLowerCase();

  // Command not found
  if (
    errorLower.includes('command not found') ||
    errorLower.includes('no such file') ||
    errorLower.includes('cannot find')
  ) {
    return {
      type: 'command_not_found',
      title: 'Command Not Found',
      message: `The command for "${serviceName || 'this service'}" is not installed or not in your PATH.`,
      suggestions: [
        'Check if the service is installed',
        'Use the full path to the executable (e.g., /usr/local/bin/ollama)',
        'Install the service following the official guide',
      ],
      actions: [
        {
          label: 'View Installation Guide',
          type: 'open_url',
          payload: getInstallationGuide(serviceName),
        },
      ],
    };
  }

  // Port occupied
  if (
    errorLower.includes('address already in use') ||
    errorLower.includes('port is already allocated') ||
    errorLower.includes('bind: address already in use')
  ) {
    const portMatch = error.match(/:(\d+)/);
    const port = portMatch ? portMatch[1] : 'unknown';

    return {
      type: 'port_occupied',
      title: 'Port Already in Use',
      message: `Port ${port} is already occupied by another process.`,
      suggestions: [
        `Stop the process using port ${port}`,
        'Change the port number in service configuration',
        'Use the "Stop" button to clean up old processes',
      ],
      actions: [
        {
          label: `Find process on port ${port}`,
          type: 'copy',
          payload: `lsof -ti:${port}`,
        },
        {
          label: `Kill process on port ${port}`,
          type: 'copy',
          payload: `kill -9 $(lsof -ti:${port})`,
        },
      ],
    };
  }

  // Permission denied
  if (
    errorLower.includes('permission denied') ||
    errorLower.includes('eacces') ||
    errorLower.includes('access is denied')
  ) {
    return {
      type: 'permission_denied',
      title: 'Permission Denied',
      message: 'The application does not have permission to execute this command.',
      suggestions: [
        'Make sure the executable has execute permissions',
        'Run the command manually to check if sudo is required',
        'Check file/directory permissions',
      ],
      actions: [
        {
          label: 'How to fix permissions (macOS/Linux)',
          type: 'copy',
          payload: 'chmod +x /path/to/command',
        },
      ],
    };
  }

  // Timeout
  if (errorLower.includes('timeout') || errorLower.includes('timed out')) {
    return {
      type: 'timeout',
      title: 'Connection Timeout',
      message: 'The service took too long to respond.',
      suggestions: [
        'The service might be starting up - wait a moment and refresh',
        'Check if the service is actually running (view logs)',
        'Verify network/firewall settings',
      ],
    };
  }

  // Unknown error
  return {
    type: 'unknown',
    title: 'Error',
    message: error,
    suggestions: [
      'Check the service logs for more details',
      'Verify the service configuration is correct',
      'Try stopping and restarting the service',
    ],
  };
}

function getInstallationGuide(serviceName?: string): string {
  const guides: Record<string, string> = {
    ollama: 'https://ollama.ai/download',
    'lm studio': 'https://lmstudio.ai',
    'llama.cpp': 'https://github.com/ggerganov/llama.cpp',
    vllm: 'https://docs.vllm.ai/en/latest/getting_started/installation.html',
    'text generation webui': 'https://github.com/oobabooga/text-generation-webui#installation',
  };

  const key = serviceName?.toLowerCase() || '';
  return guides[key] || 'https://github.com/search?q=' + encodeURIComponent(serviceName || 'ai service installation');
}

/**
 * Format error message for user display
 */
export function formatErrorForUser(error: unknown, context?: string): string {
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message: unknown }).message;
    if (typeof message === 'string') return message;
  }
  return context ? `${context}: Unknown error occurred` : 'Unknown error occurred';
}
