import sharp from "sharp";

const WHITE_VARIANT_BLACK_POINT = 40;
const WHITE_VARIANT_WHITE_PERCENTILE = 0.85;
const WHITE_VARIANT_GAMMA = 0.6;
const OPAQUE_ALPHA_THRESHOLD = 128;

function getLuminance(red: number, green: number, blue: number) {
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function getDataUrl(buffer: Buffer, mimeType: string) {
  return `data:${mimeType};base64,${buffer.toString("base64")}`;
}

async function getTrimmedImage(image: Buffer) {
  try {
    return await sharp(image).trim().toBuffer();
  } catch {
    return image;
  }
}

export async function getHasTrimmableBorder(image: Buffer) {
  const [original, trimmed] = await Promise.all([
    sharp(image).metadata(),
    sharp(await getTrimmedImage(image)).metadata(),
  ]);
  return original.width !== trimmed.width || original.height !== trimmed.height;
}

function getOpaqueLuminances(pixels: Buffer) {
  const luminances: number[] = [];
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] > OPAQUE_ALPHA_THRESHOLD) {
      luminances.push(getLuminance(pixels[i], pixels[i + 1], pixels[i + 2]));
    }
  }
  return luminances.sort((first, second) => first - second);
}

/**
 * Recolors an icon to the white style: dark outlines stay black, everything
 * else is stretched towards white (keeping some shading), alpha is preserved.
 */
async function getWhiteVariantImage(image: Buffer) {
  const { data: pixels, info } = await sharp(image)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const luminances = getOpaqueLuminances(pixels);
  const whitePoint = Math.max(
    luminances[
      Math.floor(luminances.length * WHITE_VARIANT_WHITE_PERCENTILE)
    ] ?? 255,
    WHITE_VARIANT_BLACK_POINT + 1,
  );

  const whitePixels = Buffer.alloc(pixels.length);
  for (let i = 0; i < pixels.length; i += 4) {
    const luminance = getLuminance(pixels[i], pixels[i + 1], pixels[i + 2]);
    const level = Math.min(
      Math.max(
        (luminance - WHITE_VARIANT_BLACK_POINT) /
          (whitePoint - WHITE_VARIANT_BLACK_POINT),
        0,
      ),
      1,
    );
    const value = Math.round(255 * level ** WHITE_VARIANT_GAMMA);
    whitePixels[i] = value;
    whitePixels[i + 1] = value;
    whitePixels[i + 2] = value;
    whitePixels[i + 3] = pixels[i + 3];
  }

  return sharp(whitePixels, { raw: info }).webp({ lossless: true }).toBuffer();
}

export async function getProcessedTraitImages(image: Buffer) {
  const trimmedImage = await getTrimmedImage(image);
  const [colorImage, whiteImage] = await Promise.all([
    sharp(trimmedImage).webp({ lossless: true }).toBuffer(),
    getWhiteVariantImage(trimmedImage),
  ]);

  return {
    imageUrl: getDataUrl(colorImage, "image/webp"),
    whiteImageUrl: getDataUrl(whiteImage, "image/webp"),
  };
}

export async function getProcessedTroopImage(image: Buffer) {
  const trimmedImage = await getTrimmedImage(image);
  const troopImage = await sharp(trimmedImage).webp({ quality: 90 }).toBuffer();
  return getDataUrl(troopImage, "image/webp");
}
