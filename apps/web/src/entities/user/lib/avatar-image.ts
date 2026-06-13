export const AVATAR_MAX_FILE_SIZE = 5 * 1024 * 1024;
export const AVATAR_ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const AVATAR_MAX_DATA_URL_LENGTH = 80_000;
const AVATAR_TARGET_SIZES = [512, 448, 384, 320, 256] as const;
const AVATAR_QUALITY_STEPS = [0.86, 0.78, 0.7, 0.62, 0.54, 0.46] as const;

function loadAvatarImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Unable to load avatar image"));
    };

    image.src = objectUrl;
  });
}

function renderAvatarDataUrl(image: HTMLImageElement, size: number, quality: number): string {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to prepare avatar image");
  }

  const sourceSize = Math.min(image.naturalWidth, image.naturalHeight);
  const sourceX = Math.max((image.naturalWidth - sourceSize) / 2, 0);
  const sourceY = Math.max((image.naturalHeight - sourceSize) / 2, 0);

  canvas.width = size;
  canvas.height = size;
  context.drawImage(image, sourceX, sourceY, sourceSize, sourceSize, 0, 0, size, size);

  const webpDataUrl = canvas.toDataURL("image/webp", quality);

  if (webpDataUrl.startsWith("data:image/webp")) {
    return webpDataUrl;
  }

  return canvas.toDataURL("image/jpeg", quality);
}

export async function createAvatarDataUrl(file: File): Promise<string> {
  const image = await loadAvatarImage(file);

  for (const size of AVATAR_TARGET_SIZES) {
    for (const quality of AVATAR_QUALITY_STEPS) {
      const dataUrl = renderAvatarDataUrl(image, size, quality);

      if (dataUrl.length <= AVATAR_MAX_DATA_URL_LENGTH) {
        return dataUrl;
      }
    }
  }

  throw new Error("Avatar image is too large");
}
