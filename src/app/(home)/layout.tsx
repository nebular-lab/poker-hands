import { redirect } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { getAuthenticatedUser } from "@/server/lib/auth";

export default async function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const userResult = await getAuthenticatedUser();
  const user = userResult.success ? userResult.data : null;

  // 認証済み＋未登録 → 登録ページへ
  if (user && !user.userId) {
    redirect("/register");
  }

  // 登録済みユーザーはユーザーページへ
  if (user?.userId) {
    redirect(`/u/${user.userId}`);
  }

  return (
    <>
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
