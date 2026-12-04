import { redirect } from "next/navigation";

// The copilot team's page is /comment-ca-marche; keep this old address working.
export default function CopilotePage() {
  redirect("/comment-ca-marche");
}
