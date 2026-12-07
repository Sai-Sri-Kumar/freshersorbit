"use server";

import { revalidatePath } from "next/cache";
import {
  createRoleFamilyForAdmin,
  RoleFamilyAuthorizationError,
  RoleFamilyInputError,
  setRoleFamilyActiveForAdmin,
  updateRoleFamilyForAdmin,
} from "@/lib/supabase/role-families";

export type RoleFamilyActionResult =
  | { ok: true; familyId: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function rejectUnexpectedFields(formData: FormData, allowed: Set<string>) {
  for (const key of formData.keys()) {
    if (!allowed.has(key)) return `Unsupported form field: ${key}.`;
  }
  return null;
}

function inputFromForm(formData: FormData, creating: boolean) {
  const displayOrderRaw = text(formData, "display_order");
  const activeRaw = formData.get("is_active");
  return {
    name: formData.get("name") ?? "",
    slug: formData.get("slug") ?? "",
    description: formData.get("description") ?? null,
    industry: formData.get("industry") ?? null,
    is_active: activeRaw === null && creating
      ? true
      : activeRaw === "true" ? true : activeRaw === "false" ? false : activeRaw,
    display_order: displayOrderRaw === "" ? (creating ? 0 : NaN) : Number(displayOrderRaw),
  };
}

function safeActionError(error: unknown): RoleFamilyActionResult {
  if (error instanceof RoleFamilyInputError) {
    return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
  }
  if (error instanceof RoleFamilyAuthorizationError) {
    return { ok: false, error: error.message };
  }
  return { ok: false, error: "Unable to save the role family. Please try again." };
}

export async function saveRoleFamily(formData: FormData): Promise<RoleFamilyActionResult> {
  const allowed = new Set(["id", "name", "slug", "description", "industry", "display_order", "is_active"]);
  const unexpected = rejectUnexpectedFields(formData, allowed);
  if (unexpected) return { ok: false, error: unexpected };

  const id = text(formData, "id").trim();
  const creating = !id;
  try {
    const family = creating
      ? await createRoleFamilyForAdmin(inputFromForm(formData, true))
      : await updateRoleFamilyForAdmin(id, inputFromForm(formData, false));
    revalidatePath("/admin/role-families");
    return { ok: true, familyId: family.id };
  } catch (error) {
    return safeActionError(error);
  }
}

export async function changeRoleFamilyStatus(formData: FormData): Promise<RoleFamilyActionResult> {
  const allowed = new Set(["id", "is_active"]);
  const unexpected = rejectUnexpectedFields(formData, allowed);
  if (unexpected) return { ok: false, error: unexpected };

  const id = text(formData, "id").trim();
  const activeValue = text(formData, "is_active");
  if (activeValue !== "true" && activeValue !== "false") {
    return { ok: false, error: "Choose a valid role family status." };
  }
  try {
    const family = await setRoleFamilyActiveForAdmin(id, activeValue === "true");
    revalidatePath("/admin/role-families");
    return { ok: true, familyId: family.id };
  } catch (error) {
    return safeActionError(error);
  }
}
