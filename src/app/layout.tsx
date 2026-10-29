import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: {
    default: "Grindboard — A little better, every day",
    template: "%s · Grindboard",
  },
  description:
    "A focused student workspace for DSA practice, revision, and interview preparation.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
