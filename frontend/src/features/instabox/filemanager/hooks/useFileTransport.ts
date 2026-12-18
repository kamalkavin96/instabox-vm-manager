import { createContext, useContext } from 'react';
import type { FileTransport } from '../types/fileManager.types';

export const FileTransportContext = createContext<FileTransport>('api');

export const useFileTransport = () => useContext(FileTransportContext);

const KEY = 'instabox.filemanager.transport.v1';

export function loadFileTransport(): FileTransport {
  try { return localStorage.getItem(KEY) === 'sftp' ? 'sftp' : 'api'; }
  catch { return 'api'; }
}

export function saveFileTransport(transport: FileTransport): void {
  try { localStorage.setItem(KEY, transport); } catch { /* preference only */ }
}
