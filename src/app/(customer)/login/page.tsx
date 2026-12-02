
import LoginForm from "@/components/auth/LoginForm";

// Only same-site paths, so the link can't send people to another site.
function safeRedirect(next: string | string[] | undefined) {
  return typeof next === "string" &&
    next.startsWith("/") &&
    !next.startsWith("//") &&
    !next.startsWith("/\\")
    ? next
    : "/";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="mb-2 text-2xl font-bold">
          Login
        </h1>

        <p className="mb-6 text-sm text-gray-500">
          Login with Google or your phone number.
        </p>

        <LoginForm redirectTo={safeRedirect(next)} />
      </div>
    </main>
  );
}
