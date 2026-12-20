import { redirect } from "next/navigation";

export default function AdminIntegrationsRedirectPage() {
  redirect("/admin/pixel-tracking");
}
