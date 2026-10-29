import { redirect } from "next/navigation";
import { verifiedAccount } from "@/lib/supabase/server";
import { safeDestination } from "@/features/auth/model";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata = { title: "Create account" };
export default async function Signup({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if ((await verifiedAccount()).user) redirect(safeDestination(params.next));
  return <AuthForm kind="signup" next={safeDestination(params.next)} />;
}
