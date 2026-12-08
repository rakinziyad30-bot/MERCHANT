import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { getApiErrorMessage } from "../services/api";

export function LoginPage() {
  const { login, sessionExpiredMessage, clearSessionExpiredMessage } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    clearSessionExpiredMessage();
    setSubmitting(true);

    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.fullName}`, "success");

      if (user.role === "OWNER") {
        navigate("/owner", { replace: true });
      } else if (fromPath && !fromPath.startsWith("/owner")) {
        navigate(fromPath, { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to sign in."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-lg border border-[#E5E1D8] bg-white p-7 sm:p-8">
        <div className="mb-6">
          <p className="font-mono text-[11px] font-medium tracking-widest text-[#4D5D42] uppercase">
            MERCHANT Account
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#171715]">
            Sign in to your account
          </h1>
          <p className="mt-1 text-sm text-[#5C5B56]">
            Access your customer orders or manage your stores in Owner Studio.
          </p>
        </div>

        {(sessionExpiredMessage || error) && (
          <div className="mb-5 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error || sessionExpiredMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-[#171715]">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#171715] placeholder:text-[#8C8A82] focus:border-[#4D5D42] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-[#171715]">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1.5 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#171715] placeholder:text-[#8C8A82] focus:border-[#4D5D42] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#171715] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4D5D42] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E5E1D8] pt-5 text-center text-sm text-[#5C5B56]">
          New to MERCHANT?{" "}
          <Link to="/register" className="font-medium text-[#171715] underline underline-offset-4">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
