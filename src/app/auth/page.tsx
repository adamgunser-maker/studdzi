import { getServerSession } from "@/lib/auth/session";
import { AppShell } from "@/components/AppShell";
import { AuthSandboxClient } from "@/components/AuthSandboxClient";

export default async function AuthPage() {
  const session = await getServerSession();

  return (
    <AppShell session={session}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <AuthSandboxClient />
      </div>
    </AppShell>
  );
}
