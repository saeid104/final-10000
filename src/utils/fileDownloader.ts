import { Capacitor, registerPlugin } from '@capacitor/core';

const BackupFile = registerPlugin<{ save(options: { filename: string; content: string }): Promise<{ saved: boolean }> }>('BackupFile');

/**
 * Robust file downloader and sharer utility for Mobile, Desktop, and PWA environments
 */

/**
 * Downloads a string content as a text file (UTF-8 with BOM for correct Persian display)
 */
export function downloadTextFile(content: string, filename: string, mimeType = 'application/json;charset=utf-8'): boolean {
  try {
    const bom = '\uFEFF';
    const blob = new Blob([bom + content], { type: mimeType });
    return downloadBlobFile(blob, filename, mimeType);
  } catch (err) {
    console.error('Error in text file download:', err);
    return false;
  }
}

/**
 * Robust Blob file downloader with support for modern File System Access API (Save As Picker)
 */
export async function saveOrPickFile(
  contentOrBlob: string | Blob,
  filename: string,
  mimeType = 'application/json'
): Promise<{ success: boolean; method: 'picker' | 'blob_download' | 'share' | 'android'; savedPath?: string }> {
  if (Capacitor.getPlatform() === 'android') {
    try {
      const content = typeof contentOrBlob === 'string' ? contentOrBlob : await contentOrBlob.text();
      const result = await BackupFile.save({ filename, content });
      return { success: result.saved, method: 'android' };
    } catch (error) {
      console.error('Backup file save failed:', error);
      return { success: false, method: 'android' };
    }
  }
  const blob = typeof contentOrBlob === 'string' 
    ? new Blob(['\uFEFF' + contentOrBlob], { type: mimeType })
    : contentOrBlob;

  // 1. Try modern File System Access API (allows user to select their desired folder directly)
  if (typeof window !== 'undefined' && 'showSaveFilePicker' in window) {
    try {
      const ext = filename.split('.').pop() || 'json';
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: 'فایل پشتیبان / سند شیفت‌یار',
            accept: { [mimeType]: [`.${ext}`] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return { success: true, method: 'picker', savedPath: handle.name || filename };
    } catch (pickerErr: any) {
      // User cancelled picker or permission denied; fallback to normal download
      if (pickerErr.name === 'AbortError') {
        return { success: false, method: 'picker' };
      }
      console.warn('showSaveFilePicker failed or was not allowed, falling back to download:', pickerErr);
    }
  }

  // 2. Standard Blob Download
  const ok = downloadBlobFile(blob, filename, mimeType);
  return { 
    success: ok, 
    method: 'blob_download', 
    savedPath: undefined
  };
}

/**
 * Direct Blob downloader using ObjectURL and hidden <a> trigger
 */
export function downloadBlobFile(blob: Blob, filename: string, mimeType = 'application/octet-stream'): boolean {
  try {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.setAttribute('download', filename);
    link.style.display = 'none';

    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
      try {
        URL.revokeObjectURL(url);
      } catch {}
    }, 3000);
    return true;
  } catch (err) {
    console.error('downloadBlobFile error:', err);
    return false;
  }
}

/**
 * Downloads an Image DataURL or Blob on mobile and desktop
 */
export function downloadImageFile(dataUrlOrBlob: string | Blob, filename: string): boolean {
  try {
    let url: string;
    let isCreatedBlob = false;

    if (typeof dataUrlOrBlob === 'string') {
      if (dataUrlOrBlob.startsWith('data:')) {
        // Convert data URL to Blob for better mobile download compatibility
        const arr = dataUrlOrBlob.split(',');
        const mimeMatch = arr[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/png';
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });
        url = URL.createObjectURL(blob);
        isCreatedBlob = true;
      } else {
        url = dataUrlOrBlob;
      }
    } else {
      url = URL.createObjectURL(dataUrlOrBlob);
      isCreatedBlob = true;
    }

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.target = '_blank';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
      if (isCreatedBlob) {
        URL.revokeObjectURL(url);
      }
    }, 2000);
    return true;
  } catch (err) {
    console.error('Error downloading image:', err);
    return false;
  }
}

/**
 * Shares a text or file via Web Share API or falls back to download / copy
 */
export async function shareOrDownloadFile(params: {
  title: string;
  text: string;
  filename?: string;
  fileContent?: string;
  fileMimeType?: string;
  imageBlob?: Blob;
}): Promise<{ success: boolean; method: 'native_share' | 'download' | 'clipboard' }> {
  const { title, text, filename = 'report.txt', fileContent, fileMimeType = 'text/plain', imageBlob } = params;

  // 1. Try Native Share with File
  if (navigator.canShare && (imageBlob || fileContent)) {
    try {
      let file: File | null = null;
      if (imageBlob) {
        file = new File([imageBlob], filename, { type: imageBlob.type || 'image/png' });
      } else if (fileContent) {
        const blob = new Blob(['\uFEFF' + fileContent], { type: fileMimeType });
        file = new File([blob], filename, { type: fileMimeType });
      }

      if (file && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title,
          text,
          files: [file],
        });
        return { success: true, method: 'native_share' };
      }
    } catch (e: any) {
      if (e.name === 'AbortError') {
        return { success: false, method: 'native_share' };
      }
      console.warn('Native file share error, falling back to download:', e);
    }
  }

  // 2. Try Native Share with Text
  if (navigator.share) {
    try {
      await navigator.share({
        title,
        text: fileContent ? `${text}\n\n${fileContent}` : text,
      });
      return { success: true, method: 'native_share' };
    } catch (e: any) {
      if (e.name === 'AbortError') {
        return { success: false, method: 'native_share' };
      }
    }
  }

  // 3. Fallback: Download file
  if (imageBlob) {
    downloadImageFile(imageBlob, filename);
    return { success: true, method: 'download' };
  } else if (fileContent) {
    downloadTextFile(fileContent, filename, fileMimeType);
    return { success: true, method: 'download' };
  }

  // 4. Fallback: Copy to clipboard
  try {
    await navigator.clipboard.writeText(text);
    return { success: true, method: 'clipboard' };
  } catch {
    return { success: false, method: 'clipboard' };
  }
}
