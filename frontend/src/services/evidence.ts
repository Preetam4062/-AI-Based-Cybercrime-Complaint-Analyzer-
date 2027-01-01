const allowed: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf', txt: 'text/plain',
};

export function fileSize(bytes: number) {
  return bytes < 1024 ? bytes + ' B' : bytes < 1048576 ? Math.ceil(bytes / 1024) + ' KB'
    : (bytes / 1048576).toFixed(2) + ' MB';
}

// Catch obvious mistakes before review. The server independently decodes every upload.
export async function checkEvidence(files: File[]) {
  if (!files.length || files.length > 5) return 'Choose between one and five files.';
  if (files.reduce((total, file) => total + file.size, 0) > 3 * 1024 * 1024) return 'Keep all attachments within 3 MB.';
  const seen: Uint8Array[] = [];
  for (const file of files) {
    const ext = file.name.toLowerCase().split('.').pop() || '';
    if (!file.size || file.name.length > 160 || !file.name.includes('.') || file.type !== allowed[ext]) {
      return 'Use non-empty PNG, JPG, PDF or UTF-8 TXT files with short filenames.';
    }
    const data = new Uint8Array(await file.arrayBuffer());
    if (seen.some(old => old.length === data.length && old.every((n, i) => n === data[i]))) {
      return 'The same file was selected twice.';
    }
    seen.push(data);
    if (ext === 'txt') {
      if (file.size > 65536) return 'A text file may contain up to 64 KB.';
      const text = new TextDecoder('utf-8', { fatal: true }).decode(data);
      if (!/[\p{L}\p{N}]/u.test(text) || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)) return 'Choose a readable text file.';
    } else if (ext === 'pdf') {
      const decoder = new TextDecoder();
      if (decoder.decode(data.slice(0, 5)) !== '%PDF-' || !decoder.decode(data.slice(-1024)).includes('%%EOF')) {
        return 'Choose a complete PDF file.';
      }
    } else {
      const head = file.type === 'image/png' ? [137, 80, 78, 71, 13, 10, 26, 10] : [255, 216, 255];
      if (!head.every((x, i) => data[i] === x)) return 'The image format does not match its filename.';
      const image = await createImageBitmap(file);
      const tooLarge = image.width * image.height > 12000000;
      image.close();
      if (tooLarge) return 'Use an image of up to 12 megapixels.';
    }
  }
  return '';
}
