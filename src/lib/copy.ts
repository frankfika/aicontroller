import { toastSuccess, toastError } from './toast';

export async function copyText(text: string, label?: string) {
  try {
    await navigator.clipboard.writeText(text);
    toastSuccess(label ? `${label} copied!` : 'Copied to clipboard!');
  } catch {
    toastError('Copy failed');
  }
}
