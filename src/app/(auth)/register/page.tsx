import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { getAuthenticatedUser } from "@/server/lib/auth";

export default async function RegisterPage() {
  const result = await getAuthenticatedUser();

  if (!result.success || !result.data) {
    redirect("/home");
  }

  const user = result.data;

  if (user.userId) {
    redirect(`/u/${user.userId}`);
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-md space-y-8">
        <h1 className="text-center text-4xl font-bold">Welcome</h1>
        <RegisterForm />
      </div>
    </div>
  );
}
