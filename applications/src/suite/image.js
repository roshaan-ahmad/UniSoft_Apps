// null: nothing chosen. false: not accepted. Otherwise a data URL.
export async function picture(file) {
  if (!file?.size) return null;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 300_000) return false;
  return `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`;
}
