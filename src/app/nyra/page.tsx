import { redirect } from "next/navigation";

// /nyra is the old address — Freya lives at /freya now.
// AJ's saved /nyra link keeps working via this redirect.
export default function NyraPage() {
  redirect("/freya");
}
