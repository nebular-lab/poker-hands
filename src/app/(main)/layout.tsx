import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getAuthenticatedUser } from "@/server/lib/auth";

export default async function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const userResult = await getAuthenticatedUser();
  const user = userResult.success ? userResult.data : null;

  return (
    <>
      <Header user={user} />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
