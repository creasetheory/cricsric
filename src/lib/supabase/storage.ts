import { createClient } from "./client";

export type MediaFolder =
  | "tournaments"
  | "teams"
  | "players"
  | "officials"
  | "sponsors";

export async function uploadMedia(
  file: File,
  folder: MediaFolder
): Promise<string> {
  const supabase = createClient();
  const ext = file.name.split(".").pop() || "png";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from("media")
    .upload(path, file, { upsert: false });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from("media").getPublicUrl(path);
  return data.publicUrl;
}
