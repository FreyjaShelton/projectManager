import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "../shared";

// Redraws a picture that is too big, or of a kind not stored, as a smaller WebP.
async function shrink(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  let scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  for (;;) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const result = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.85));
    if (!result) throw new Error("The image could not be read.");
    if (result.size <= MAX_IMAGE_BYTES) return result;
    scale *= 0.7;
  }
}

// Saves an image and returns the address it can be shown from.
export async function uploadImage(file: File): Promise<string> {
  const image = IMAGE_TYPES.includes(file.type) && file.size <= MAX_IMAGE_BYTES ? file : await shrink(file);
  const res = await fetch("/api/images", { method: "POST", headers: { "Content-Type": image.type }, body: image });
  const reply = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
  if (!res.ok || !reply?.url) throw new Error(reply?.error ?? "");
  return reply.url;
}
