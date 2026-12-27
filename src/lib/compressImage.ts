import imageCompression from 'browser-image-compression';

export async function compressImage(file: File): Promise<File> {
  const options = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1200,
    useWebWorker: true,
    fileType: 'image/webp',
  };
  try {
    return await imageCompression(file, options);
  } catch (err) {
    console.error('Image compression failed, using original:', err);
    return file;
  }
}
