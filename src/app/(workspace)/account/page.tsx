import { redirect } from "next/navigation";
import { verifiedAccount } from "@/lib/supabase/server";
import { AccountSection } from "@/components/auth/account-section";
export const metadata = { title: "Account settings" };
export const dynamic = "force-dynamic";
export default async function AccountPage() {
  if (!(await verifiedAccount()).user) redirect("/login?next=/account");
  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            Your identity, your space
          </div>
          <h1>
            Your <em>account.</em>
          </h1>
          <p>Secure sign-in. A separate preparation space on this device.</p>
        </div>
      </div>
      <AccountSection />
    </>
  );
}
