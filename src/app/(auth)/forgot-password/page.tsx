import { AuthForm } from "@/components/auth/auth-form";
export const metadata = { title: "Reset password" };
export default async function Forgot({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <AuthForm kind="forgot" linkError={!!params.error} />;
}
