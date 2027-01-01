import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  User,
  UserCog,
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
} from "lucide-react";

import { AuthContext } from "../context/AuthContext";

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const auth = useContext(AuthContext);

  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (isRegistering && !name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      if (isRegistering) {
        await auth.register(
          name.trim(),
          email.trim(),
          password
        );

        navigate("/", { replace: true });
        return;
      }

      const response = await auth.login(
        email.trim(),
        password,
        rememberMe
      );

      const actualRole =
        response?.user?.role === "admin" ? "admin" : "user";

      if (role !== actualRole) {
        if (typeof auth.logout === "function") {
          auth.logout();
        } else {
          localStorage.removeItem("token");
          sessionStorage.removeItem("token");
        }

        if (role === "admin") {
          setError(
            "This account is not registered as an Administrator."
          );
        } else {
          setError(
            "This account is an Administrator account. Please select Administrator."
          );
        }

        return;
      }

      if (actualRole === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          "Unable to login. Please check your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsRegistering((value) => !value);
    setName("");
    setEmail("");
    setPassword("");
    setRole("user");
    setError("");
    setShowPassword(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="w-full"
    >
      {/* AUTH CARD */}
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60 sm:p-9 dark:border-[rgba(148,163,184,0.16)] dark:bg-[#101828] dark:shadow-2xl dark:shadow-black/40">
        {/* CARD HEADER */}
        <div className="mb-7">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-[#F8FAFC]">
            {isRegistering ? "Create your account" : "Welcome back"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-[#94A3B8]">
            {isRegistering
              ? "Set up your CyberSense AI workspace credentials."
              : "Sign in to access your CyberSense AI workspace."}
          </p>
        </div>

        {/* ERROR BANNER */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="leading-snug">{error}</span>
          </div>
        )}

        {/* FORM */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* FULL NAME (REGISTER ONLY) */}
          {isRegistering && (
            <div>
              <label
                htmlFor="full-name"
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-[#CBD5E1]"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" />
                <input
                  id="full-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your name"
                  autoComplete="name"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0EA5E9] focus:outline-none focus:ring-2 focus:ring-sky-500/25 dark:border-[#1E293B] dark:bg-[#0B1220] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] dark:focus:border-[#22D3EE]"
                />
              </div>
            </div>
          )}

          {/* EMAIL */}
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-slate-700 dark:text-[#CBD5E1]"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" />
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0EA5E9] focus:outline-none focus:ring-2 focus:ring-sky-500/25 dark:border-[#1E293B] dark:bg-[#0B1220] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] dark:focus:border-[#22D3EE]"
              />
            </div>
          </div>

          {/* PASSWORD */}
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-slate-700 dark:text-[#CBD5E1]"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete={isRegistering ? "new-password" : "current-password"}
                className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0EA5E9] focus:outline-none focus:ring-2 focus:ring-sky-500/25 dark:border-[#1E293B] dark:bg-[#0B1220] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] dark:focus:border-[#22D3EE]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 dark:text-[#64748B] dark:hover:text-[#CBD5E1]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* ROLE SELECTOR */}
          {!isRegistering && (
            <div>
              <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-[#CBD5E1]">
                Login As
              </span>

              <div className="grid grid-cols-2 gap-3">
                {/* USER */}
                <button
                  type="button"
                  onClick={() => setRole("user")}
                  aria-pressed={role === "user"}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 ${
                    role === "user"
                      ? "border-sky-500/70 bg-sky-500/10 shadow-sm shadow-sky-500/10"
                      : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100/70 dark:border-[#1E293B] dark:bg-[#0B1220] dark:hover:border-slate-700 dark:hover:bg-[#0F172A]"
                  }`}
                >
                  <div
                    className={`mb-2.5 flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                      role === "user"
                        ? "border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-[#38BDF8]"
                        : "border-slate-200 bg-white text-slate-500 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-[#94A3B8]"
                    }`}
                  >
                    <User className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                    User
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                    Standard access
                  </p>
                </button>

                {/* ADMINISTRATOR */}
                <button
                  type="button"
                  onClick={() => setRole("admin")}
                  aria-pressed={role === "admin"}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 ${
                    role === "admin"
                      ? "border-sky-500/70 bg-sky-500/10 shadow-sm shadow-sky-500/10"
                      : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100/70 dark:border-[#1E293B] dark:bg-[#0B1220] dark:hover:border-slate-700 dark:hover:bg-[#0F172A]"
                  }`}
                >
                  <div
                    className={`mb-2.5 flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                      role === "admin"
                        ? "border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-[#38BDF8]"
                        : "border-slate-200 bg-white text-slate-500 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-[#94A3B8]"
                    }`}
                  >
                    <UserCog className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                    Administrator
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                    Admin access
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* REMEMBER ME + FORGOT PASSWORD */}
          {!isRegistering && (
            <div className="flex items-center justify-between gap-3 pt-0.5">
              <label className="flex cursor-pointer select-none items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#0EA5E9] focus:ring-2 focus:ring-sky-500/30 dark:border-slate-600"
                />
                <span className="text-sm text-slate-600 dark:text-[#CBD5E1]">
                  Remember me
                </span>
              </label>

              <button
                type="button"
                onClick={() => navigate("/forgot-password")}
                className="text-sm font-medium text-sky-600 transition-colors hover:text-sky-700 focus:outline-none focus-visible:underline dark:text-[#38BDF8] dark:hover:text-[#7DD3FC]"
              >
                Forgot password?
              </button>
            </div>
          )}

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] px-4 text-sm font-semibold text-white shadow-md shadow-sky-500/20 transition-all hover:from-[#0EA5E9] hover:to-[#38BDF8] hover:shadow-lg hover:shadow-sky-500/25 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101828] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {loading
                ? "Please wait..."
                : isRegistering
                  ? "Create Account"
                  : role === "admin"
                    ? "Login as Administrator"
                    : "Login as User"}
            </span>
          </button>
        </form>

        {/* MODE SWITCH */}
        <div className="mt-6 border-t border-slate-200 pt-5 text-center dark:border-slate-800/80">
          <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
            {isRegistering
              ? "Already have an account?"
              : "Don't have an account?"}{" "}
            <button
              type="button"
              onClick={switchMode}
              className="font-semibold text-sky-600 transition-colors hover:text-sky-700 focus:outline-none focus-visible:underline dark:text-[#38BDF8] dark:hover:text-[#7DD3FC]"
            >
              {isRegistering ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
      </div>

      {/* FOOTER OUTSIDE CARD */}
      <p className="mt-6 text-center text-xs tracking-wide text-slate-500 dark:text-[#64748B]">
        Secured with JWT &amp; bcrypt &bull; CyberSense AI
      </p>
    </motion.div>
  );
};

export default LoginPage;
