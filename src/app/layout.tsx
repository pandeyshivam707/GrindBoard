import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@/styles/globals.css";
import "@/styles/auth.css";
import { AuthProvider } from "@/components/auth/auth-provider";
import { verifiedAccount } from "@/lib/supabase/server";

// Identity/configuration are request-specific, including builds made without keys.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Grindboard — A little better, every day",
    template: "%s · Grindboard",
  },
  description:
    "A focused student workspace for DSA practice, revision, and interview preparation.",
  icons: { icon: "/icon.svg" },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const auth = await verifiedAccount();
  return (
    <html lang="en">
      <body>
        <AuthProvider
          initialUser={auth.user}
          config={auth.config}
          configurationError={auth.error}
          sessionError={auth.sessionError}
        >
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
