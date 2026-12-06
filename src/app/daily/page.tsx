import { redirect } from "next/navigation";

/** Canonical Daily Discovery lives on the home page, not on its own
 *  page — /daily redirects there. */
export default function DailyPage() {
  redirect("/");
}
