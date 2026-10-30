import { redirect } from "next/navigation";
import { verifiedAccount } from "@/lib/supabase/server";
import { safeDestination } from "@/features/auth/model";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata = { title: "Sign in" };
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const auth = await verifiedAccount();
  if (auth.user) redirect(safeDestination(params.next));
  return (
    <AuthForm
      kind="login"
      next={safeDestination(params.next)}
      notice={typeof params.notice === "string" ? params.notice : undefined}
      linkError={!!params.error}
    />
  );
}
