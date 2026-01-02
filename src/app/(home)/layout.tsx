import { Footer } from "@/components/layout/Footer";
import { SimpleHeader } from "@/components/layout/SimpleHeader";
import { getAuthenticatedUser } from "@/server/lib/auth";

export default async function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const userResult = await getAuthenticatedUser();
  const user = userResult.success ? userResult.data : null;

  return (
    <>
      <SimpleHeader user={user} />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
