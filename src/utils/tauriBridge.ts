import { invoke } from '@tauri-apps/api/core';

export interface NativeVaultInfo {
  vaultPath: string;
  exportDir: string;
  isDesktop: boolean;
}

export function isTauriDesktop(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)
  );
}

export async function getNativeVaultInfo(): Promise<NativeVaultInfo | null> {
  if (!isTauriDesktop()) return null;
  try {
    return await invoke<NativeVaultInfo>('get_vault_info');
  } catch {
    return null;
  }
}

export async function loadNativeVault(): Promise<string | null> {
  if (!isTauriDesktop()) return null;
  try {
    return await invoke<string | null>('load_vault');
  } catch {
    return null;
  }
}

export async function saveNativeVault(payload: string): Promise<boolean> {
  if (!isTauriDesktop()) return false;
  try {
    await invoke('save_vault', { payload });
    return true;
  } catch {
    return false;
  }
}

export async function exportNativeTextFile(
  filename: string,
  content: string
): Promise<string | null> {
  if (!isTauriDesktop()) return null;
  try {
    return await invoke<string>('export_text_file', { filename, content });
  } catch {
    return null;
  }
}

export async function exportNativeBinaryFile(
  filename: string,
  bytes: Uint8Array
): Promise<string | null> {
  if (!isTauriDesktop()) return null;
  try {
    return await invoke<string>('export_binary_file', {
      filename,
      bytes: Array.from(bytes),
    });
  } catch {
    return null;
  }
}

export async function showMainWindow(): Promise<void> {
  if (!isTauriDesktop()) return;
  try {
    await invoke('show_main_window');
  } catch {
    // ignore if window already shown
  }
}
