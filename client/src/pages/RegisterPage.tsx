import { AlertCircle, ArrowRight, Check, Loader2, ShoppingBag, Store } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { getApiErrorMessage } from "../services/api";
import type { UserRole } from "../types";

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<UserRole>("CUSTOMER");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        fullName,
        email,
        password,
        confirmPassword,
        role,
      });
      showToast("Account created", "success", `Signed in as ${user.role}`);
      navigate(user.role === "OWNER" ? "/owner" : "/", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Registration failed."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-lg flex-col justify-center px-4 py-12">
      <div className="rounded-lg border border-[#E5E1D8] bg-white p-7 sm:p-8">
        <div className="mb-6">
          <p className="font-mono text-[11px] font-medium tracking-widest text-[#4D5D42] uppercase">
            Join MERCHANT
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#171715]">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-[#5C5B56]">
            Choose how you want to use the platform.
          </p>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <span className="block text-xs font-medium text-[#171715]">Account type</span>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRole("CUSTOMER")}
                className={`relative flex flex-col items-start rounded-md border p-4 text-left transition-colors ${
                  role === "CUSTOMER"
                    ? "border-[#4D5D42] bg-[#EBF0E6]/45"
                    : "border-[#E5E1D8] bg-[#FAF9F6] hover:border-[#C9C3B6]"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <ShoppingBag className="h-4 w-4 text-[#4D5D42]" />
                  {role === "CUSTOMER" && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#4D5D42] text-white">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-[#171715]">Customer</span>
                <span className="mt-1 text-xs leading-relaxed text-[#5C5B56]">
                  Discover products and shop online.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole("OWNER")}
                className={`relative flex flex-col items-start rounded-md border p-4 text-left transition-colors ${
                  role === "OWNER"
                    ? "border-[#4D5D42] bg-[#EBF0E6]/45"
                    : "border-[#E5E1D8] bg-[#FAF9F6] hover:border-[#C9C3B6]"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <Store className="h-4 w-4 text-[#4D5D42]" />
                  {role === "OWNER" && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#4D5D42] text-white">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-[#171715]">Owner</span>
                <span className="mt-1 text-xs leading-relaxed text-[#5C5B56]">
                  Create and manage your own online store.
                </span>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#171715]">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Elena Vance"
              className="mt-1.5 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#171715] placeholder:text-[#8C8A82] focus:border-[#4D5D42] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#171715]">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#171715] placeholder:text-[#8C8A82] focus:border-[#4D5D42] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="block text-xs font-medium text-[#171715]">
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters"
                className="mt-1.5 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#171715] placeholder:text-[#8C8A82] focus:border-[#4D5D42] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#171715]">
                Confirm password
              </label>
              <input
                id="reg-confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="mt-1.5 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#171715] placeholder:text-[#8C8A82] focus:border-[#4D5D42] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#171715] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4D5D42] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create {role === "OWNER" ? "Owner" : "Customer"} Account
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E5E1D8] pt-5 text-center text-sm text-[#5C5B56]">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-[#171715] underline underline-offset-4">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
