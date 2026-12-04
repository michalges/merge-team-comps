"use server";

import { getProcessedTraitImages, getProcessedTroopImage } from "@/lib/images";

import { checkAuth } from "./auth";

async function getUploadedImage(formData: FormData) {
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return null;
  }
  return Buffer.from(await file.arrayBuffer());
}

export async function uploadTraitImage(formData: FormData) {
  await checkAuth();

  const image = await getUploadedImage(formData);
  return image ? getProcessedTraitImages(image) : null;
}

export async function uploadTroopImage(formData: FormData) {
  await checkAuth();

  const image = await getUploadedImage(formData);
  return image ? getProcessedTroopImage(image) : null;
}
