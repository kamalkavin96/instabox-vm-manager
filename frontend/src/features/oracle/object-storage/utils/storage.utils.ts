import { API_BASE_URL } from "@/config/apiConfig";

export function formatBytes(bytes?: number | null): string {
  if (bytes == null) return 'Unknown';

  if (bytes === 0) return '0 B';

  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];

  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),

    units.length - 1
  );

  return `${(bytes / 1024 ** index).toFixed(2)} ${units[index]}`;
}

export function getDownloadUrl(
  id: number,

  objectName: string
): string {


  const params = new URLSearchParams({
    objectName,
  });

  return `${API_BASE_URL}/oracle/object-storage/${id}/objects/download?${params}`;
}
