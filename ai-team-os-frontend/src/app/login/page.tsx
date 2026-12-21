import { AuthShell } from "@/features/auth/components/AuthShell";
import { LoginForm } from "@/features/auth/components/LoginForm";

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your organizations, workspaces, and team tools."
      footerText="Don't have an account?"
      footerLinkLabel="Create an account"
      footerLinkHref="/register"
    >
      <LoginForm />
    </AuthShell>
  );
}
