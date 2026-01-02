import { redirect } from "next/navigation";
import { checkUserRegistration } from "@/app/actions/auth";

export default async function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const result = await checkUserRegistration();

  if (!result.success) {
    redirect("/home");
  }

  const { isAuthenticated, isRegistered, userId } = result.data;

  // 未認証ユーザーはホームへ
  if (!isAuthenticated) {
    redirect("/home");
  }

  // 登録済みユーザーはユーザーページへ
  if (isRegistered && userId) {
    redirect(`/u/${userId}`);
  }

  return <main className="flex-1">{children}</main>;
}
