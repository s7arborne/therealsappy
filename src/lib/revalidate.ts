import { revalidatePath } from "next/cache";

/** Refresh every page after an edit, since most content shows up in more than one place. */
export function revalidateSite() {
  revalidatePath("/", "layout");
}
