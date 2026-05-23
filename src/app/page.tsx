// ============================================================
// src/app/page.tsx  — smart root redirect
// ============================================================
import { auth } from "@/server/better-auth/config";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function RootPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  redirect("/dashboard");
}
