// Turns an upload into the gallery's JPEG with sharp. Kept apart from art.ts on purpose: sharp and its
// native libvips binaries are ~35 MB, and only the routes that take pictures (/api/art, /api/submit)
// should carry them. Everything else imports art.ts and stays small.
import { put } from "@vercel/blob";
import sharp from "sharp";
import { randomBytes } from "node:crypto";
import { bumpVersion, type Item } from "./art.js";

/**
 * Resizes to fit 1920x1080 (re-encoding also strips metadata like location), stores the picture and its
 * details in the Blob store, and returns the new item. Throws "not an image" for unreadable input.
 */
export async function addPicture(
  input: Buffer,
  fields: Omit<Item, "id" | "image" | "width" | "height" | "addedAt">,
): Promise<Item> {
  let jpeg: Buffer;
  let info: sharp.OutputInfo;
  try {
    ({ data: jpeg, info } = await sharp(input, { failOn: "none", limitInputPixels: 300_000_000 })
      .rotate()
      .resize({ width: 1920, height: 1080, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#000000" })
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer({ resolveWithObject: true }));
  } catch {
    throw new Error("not an image");
  }
  const id = `${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`;
  const image = await put(`images/${id}.jpg`, jpeg, { access: "public", contentType: "image/jpeg", addRandomSuffix: true });
  const item: Item = { ...fields, id, image: image.url, width: info.width, height: info.height, addedAt: new Date().toISOString() };
  await put(`items/${id}.json`, JSON.stringify(item), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
  });
  await bumpVersion(id);
  return item;
}
