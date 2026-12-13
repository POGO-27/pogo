import { getSupabase } from "@/lib/supabase";

export const PRIVATE_FILES_BUCKET = "pogo-private-files";
export const MAX_PRIVATE_FILE_SIZE = 10 * 1024 * 1024;
export const SIGNED_URL_SECONDS = 5 * 60;

function safeFilename(name) {
  const cleaned = String(name || "file")
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "_")
    .replace(/^\.*/, "")
    .slice(0, 120);

  return cleaned || "file";
}

async function currentUserId() {
  const { data, error } = await getSupabase().auth.getUser();

  if (error) throw error;
  if (!data.user) throw new Error("Please sign in before managing files.");

  return data.user.id;
}

function assertOwnedPath(path, userId) {
  if (
    typeof path !== "string" ||
    !path ||
    path.startsWith("/") ||
    path.includes("\\") ||
    path.split("/").some((part) => !part || part === "." || part === "..") ||
    path.split("/")[0] !== userId
  ) {
    throw new Error("This file does not belong to your account.");
  }
}

export async function uploadPrivateFile(file) {
  if (!(file instanceof File)) {
    throw new Error("Choose a valid file to upload.");
  }

  if (file.size <= 0) {
    throw new Error("The selected file is empty.");
  }

  if (file.size > MAX_PRIVATE_FILE_SIZE) {
    throw new Error("Files must be 10 MB or smaller.");
  }

  const blockedExtensions = /\.(exe|dll|bat|cmd|com|msi|sh|ps1|vbs|js|jar|scr)$/i;
  if (blockedExtensions.test(file.name)) {
    throw new Error("This file type is not allowed.");
  }

  const userId = await currentUserId();
  const path = `${userId}/${crypto.randomUUID()}/${safeFilename(file.name)}`;

  const { data, error } = await getSupabase()
    .storage
    .from(PRIVATE_FILES_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (error) throw error;

  return {
    file_uri: data.path,
    file_name: file.name,
    file_size: file.size,
    file_type: file.type || null,
  };
}

export async function createPrivateFileSignedUrl(fileUri) {
  const userId = await currentUserId();
  assertOwnedPath(fileUri, userId);

  const { data, error } = await getSupabase()
    .storage
    .from(PRIVATE_FILES_BUCKET)
    .createSignedUrl(fileUri, SIGNED_URL_SECONDS);

  if (error) throw error;
  if (!data?.signedUrl) throw new Error("Could not create a download link.");

  return { signed_url: data.signedUrl };
}

export async function deletePrivateFile(fileUri) {
  if (!fileUri) return;

  const userId = await currentUserId();
  assertOwnedPath(fileUri, userId);

  const { error } = await getSupabase()
    .storage
    .from(PRIVATE_FILES_BUCKET)
    .remove([fileUri]);

  if (error) throw error;
}

export async function deletePrivateFiles(fileUris = []) {
  const paths = [...new Set(fileUris.filter(Boolean))];
  if (!paths.length) return;

  const userId = await currentUserId();
  paths.forEach((path) => assertOwnedPath(path, userId));

  const { error } = await getSupabase()
    .storage
    .from(PRIVATE_FILES_BUCKET)
    .remove(paths);

  if (error) throw error;
}
