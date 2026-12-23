import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield,
  User,
  UserCog,
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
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
    <div className="relative min-h-screen overflow-hidden bg-slate-50 px-4 py-8 dark:bg-slate-950">

      {/* SUBTLE BACKGROUND */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-72 w-72 rounded-full bg-blue-200/30 blur-3xl dark:bg-blue-900/10" />
        <div className="absolute -bottom-32 -right-32 h-72 w-72 rounded-full bg-indigo-200/30 blur-3xl dark:bg-indigo-900/10" />
      </div>

      <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center justify-center">
        <div className="w-full">

          {/* CENTERED BRAND */}
          <div className="mb-7 flex w-full flex-col items-center justify-center text-center">

            {/* LOGO */}
            <div className="mb-4 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
              <Shield size={27} strokeWidth={2} />
            </div>

            {/* TITLE */}
            <h1 className="text-[26px] font-bold tracking-tight text-slate-900 dark:text-white">
              CyberSense
            </h1>

            {/* SUBTITLE */}
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Cybersecurity Intelligence Platform
            </p>

          </div>

          {/* MAIN CARD */}
          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-xl shadow-slate-200/40 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-black/20">

            {/* HEADING */}
            <div className="mb-6 text-center">
              <h2 className="text-[21px] font-semibold tracking-tight text-slate-900 dark:text-white">
                {isRegistering
                  ? "Create your account"
                  : "Welcome back"}
              </h2>

              <p className="mt-1.5 text-sm leading-5 text-slate-500 dark:text-slate-400">
                {isRegistering
                  ? "Create an account to access CyberSense."
                  : "Sign in to continue to CyberSense."}
              </p>
            </div>

            {/* ERROR */}
            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle
                  size={17}
                  className="mt-0.5 shrink-0"
                />

                <span className="leading-5">
                  {error}
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* NAME */}
              {isRegistering && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Full Name
                  </label>

                  <div className="group flex h-11 items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:focus-within:bg-slate-900">

                    <div className="flex h-full w-11 shrink-0 items-center justify-center text-slate-400 transition group-focus-within:text-blue-500">
                      <User size={17} />
                    </div>

                    <input
                      type="text"
                      value={name}
                      onChange={(event) =>
                        setName(event.target.value)
                      }
                      placeholder="Enter your name"
                      className="h-full min-w-0 flex-1 bg-transparent pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {/* EMAIL */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>

                <div className="group flex h-11 items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:focus-within:bg-slate-900">

                  <div className="flex h-full w-11 shrink-0 items-center justify-center text-slate-400 transition group-focus-within:text-blue-500">
                    <Mail size={17} />
                  </div>

                  <input
                    type="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    placeholder="you@example.com"
                    className="h-full min-w-0 flex-1 bg-transparent pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>

                <div className="group flex h-11 items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:focus-within:bg-slate-900">

                  {/* LOCK */}
                  <div className="flex h-full w-11 shrink-0 items-center justify-center text-slate-400 transition group-focus-within:text-blue-500">
                    <Lock size={17} />
                  </div>

                  {/* INPUT */}
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Enter your password"
                    className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                  />

                  {/* SHOW PASSWORD */}
                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    className="flex h-full w-11 shrink-0 items-center justify-center text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>

              {/* LOGIN ROLE */}
              {!isRegistering && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Login As
                  </label>

                  <div className="grid grid-cols-2 gap-3">

                    {/* USER */}
                    <button
                      type="button"
                      onClick={() => setRole("user")}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        role === "user"
                          ? "border-blue-500 bg-blue-50 shadow-sm shadow-blue-500/10 dark:bg-blue-950/30"
                          : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-950 dark:hover:bg-slate-900"
                      }`}
                    >
                      <div
                        className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${
                          role === "user"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        <User size={16} />
                      </div>

                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        User
                      </p>

                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Standard access
                      </p>
                    </button>

                    {/* ADMIN */}
                    <button
                      type="button"
                      onClick={() => setRole("admin")}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        role === "admin"
                          ? "border-blue-500 bg-blue-50 shadow-sm shadow-blue-500/10 dark:bg-blue-950/30"
                          : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-950 dark:hover:bg-slate-900"
                      }`}
                    >
                      <div
                        className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${
                          role === "admin"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        <UserCog size={16} />
                      </div>

                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Administrator
                      </p>

                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Admin access
                      </p>
                    </button>

                  </div>
                </div>
              )}

              {/* REMEMBER ME + FORGOT PASSWORD */}
              {!isRegistering && (
                <div className="flex items-center justify-between gap-3 pt-1">

                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(event) =>
                        setRememberMe(event.target.checked)
                      }
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />

                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      Remember me
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      navigate("/forgot-password")
                    }
                    className="text-sm font-medium text-blue-600 transition hover:text-blue-700 dark:text-blue-400"
                  >
                    Forgot password?
                  </button>

                </div>
              )}

              {/* SUBMIT */}
              <button
                type="submit"
                disabled={loading}
                className="h-11 w-full rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-blue-700 hover:shadow-md hover:shadow-blue-600/20 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Please wait..."
                  : isRegistering
                    ? "Create Account"
                    : role === "admin"
                      ? "Login as Administrator"
                      : "Login as User"}
              </button>

            </form>

            {/* SWITCH MODE */}
            <div className="mt-5 border-t border-slate-200 pt-5 text-center dark:border-slate-800">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {isRegistering
                  ? "Already have an account?"
                  : "Don't have an account?"}{" "}

                <button
                  type="button"
                  onClick={switchMode}
                  className="font-semibold text-blue-600 transition hover:text-blue-700 dark:text-blue-400"
                >
                  {isRegistering
                    ? "Sign in"
                    : "Create an account"}
                </button>
              </p>
            </div>

          </div>

          {/* FOOTER */}
          <p className="mt-5 text-center text-xs text-slate-400">
            CyberSense • Cybersecurity Intelligence Platform
          </p>

        </div>
      </div>
    </div>
  );
};

export default LoginPage;