import { redirect } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getAuthenticatedUser } from "@/server/lib/auth";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const userResult = await getAuthenticatedUser();
  const user = userResult.success ? userResult.data : null;

  // 未認証ユーザーはホームへ
  if (!user) {
    redirect("/home");
  }

  // 認証済み＋未登録 → 登録ページへ
  if (!user.userId) {
    redirect("/register");
  }

  return (
    <>
      <Header user={user} />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
