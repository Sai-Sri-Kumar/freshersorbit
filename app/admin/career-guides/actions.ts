"use server";

import { revalidatePath } from "next/cache";
import { normalizeCareerGuideContentForSubmission } from "@/lib/career-guides";
import {
  CareerGuideInputError,
  createCareerGuideForAdmin,
  updateCareerGuideForAdmin,
  deleteCareerGuideForAdmin,
} from "@/lib/supabase/career-guides";

export type CareerGuideActionResult =
  | { ok: true; guideId: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type DeleteCareerGuideResult =
  | { ok: true }
  | { ok: false; error: string };

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function saveCareerGuide(formData: FormData): Promise<CareerGuideActionResult> {
  const allowedFields = new Set([
    "id",
    "title",
    "slug",
    "role_family_id",
    // Older forms may still submit the legacy field; it is deliberately ignored.
    "role_family",
    "short_description",
    "meta_title",
    "meta_description",
    "publication_status",
    "content",
  ]);
  for (const key of formData.keys()) {
    if (!allowedFields.has(key)) {
      return { ok: false, error: `Unsupported form field: ${key}.` };
    }
  }

  let content: unknown;
  try {
    content = normalizeCareerGuideContentForSubmission(JSON.parse(readText(formData, "content")));
  } catch {
    return { ok: false, error: "Career Guide content is malformed. Review the form and try again." };
  }

  const publicationStatus = readText(formData, "publication_status");
  const input = {
    title: readText(formData, "title").trim(),
    slug: readText(formData, "slug").trim(),
    role_family_id: formData.has("role_family_id") ? readText(formData, "role_family_id").trim() : undefined,
    short_description: readText(formData, "short_description").trim(),
    meta_title: readText(formData, "meta_title").trim() || null,
    meta_description: readText(formData, "meta_description").trim() || null,
    content,
    publication_status: publicationStatus,
  };

  try {
    const id = readText(formData, "id");
    const guide = id
      ? await updateCareerGuideForAdmin(id, input)
      : await createCareerGuideForAdmin(input);
    revalidatePath("/admin/career-guides");
    revalidatePath(`/admin/career-guides/${guide.id}/edit`);
    return { ok: true, guideId: guide.id };
  } catch (error) {
    if (error instanceof CareerGuideInputError) {
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    }
    if (error instanceof Error && error.message.startsWith("A Career Guide with this slug already exists.")) {
      return { ok: false, error: error.message };
    }
    return {
      ok: false,
      error: "Unable to save Career Guide. Please try again.",
    };
  }
}

export async function deleteCareerGuide(formData: FormData): Promise<DeleteCareerGuideResult> {
  const allowedFields = new Set(["id"]);
  for (const key of formData.keys()) {
    if (!allowedFields.has(key)) {
      return { ok: false, error: `Unsupported form field: ${key}.` };
    }
  }

  const id = readText(formData, "id").trim();
  if (!id) {
    return { ok: false, error: "Guide ID is required." };
  }

  try {
    await deleteCareerGuideForAdmin(id);
    revalidatePath("/admin/career-guides");
    revalidatePath("/career-guides");
    revalidatePath("/sitemap.xml");
    return { ok: true };
  } catch (error) {
    if (error instanceof CareerGuideInputError) {
      return { ok: false, error: error.message };
    }
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unable to delete Career Guide. Please try again.",
    };
  }
}
