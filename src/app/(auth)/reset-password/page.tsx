import { AuthForm } from "@/components/auth/auth-form";
import { verifiedAccount } from "@/lib/supabase/server";
export const metadata = { title: "Choose a new password" };
export default async function Reset() {
  return (
    <AuthForm
      kind="reset"
      hasRecoverySession={!!(await verifiedAccount()).user}
    />
  );
}
