/**
 * Compress an image in the browser before upload.
 *
 * The API stores images as base64 data URLs inside the post document (that
 * keeps the project to two MongoDB collections and needs no file storage
 * bucket), so a 4 MB phone photo has to shrink first. We redraw it on a canvas
 * at max 1200px on the long edge and export JPEG at quality 0.82, which usually
 * lands between 100 and 350 KB.
 */
const MAX_DIMENSION = 1200;
const QUALITY = 0.82;
const HARD_LIMIT_BYTES = 2 * 1024 * 1024; // must match the API limit

export function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });
}

export function dataUrlBytes(dataUrl) {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return Math.floor((base64.length * 3) / 4);
}

export async function compressImage(file) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, WebP or GIF).');
  }
  // GIFs lose their animation on a canvas, so send small ones untouched.
  if (file.type === 'image/gif' && file.size <= HARD_LIMIT_BYTES) {
    return readAsDataUrl(file);
  }

  const sourceUrl = await readAsDataUrl(file);
  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That image could not be loaded.'));
    img.src = sourceUrl;
  });

  const scale = Math.min(1, MAX_DIMENSION / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  // White background so transparent PNGs do not turn black in JPEG.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  const compressed = canvas.toDataURL('image/jpeg', QUALITY);
  if (dataUrlBytes(compressed) > HARD_LIMIT_BYTES) {
    throw new Error('That image is still over 2 MB after compression. Try a smaller one.');
  }
  return compressed;
}
