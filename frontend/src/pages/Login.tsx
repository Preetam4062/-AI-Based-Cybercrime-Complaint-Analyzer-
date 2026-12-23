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

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");

    if (isRegistering && name.trim() === "") {
      setError("Please enter your name.");
      return;
    }

    if (email.trim() === "") {
      setError("Please enter your email.");
      return;
    }

    if (password === "") {
      setError("Please enter your password.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      /* =========================
         REGISTRATION
      ========================= */
      if (isRegistering) {
        await auth.register(
          name.trim(),
          email.trim(),
          password
        );

        navigate("/", { replace: true });
        return;
      }

      /* =========================
         LOGIN
      ========================= */
      const response = await auth.login(
        email.trim(),
        password,
        rememberMe
      );

      const actualRole =
        response?.user?.role === "admin"
          ? "admin"
          : "user";

      /* =========================
         ROLE VERIFICATION
      ========================= */
      if (role !== actualRole) {
        if (auth.logout) {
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

      /* =========================
         REDIRECT
      ========================= */
      if (actualRole === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/", { replace: true });
      }

    } catch (err: any) {
      console.error("[LOGIN ERROR]", err);

      const message =
        err?.response?.data?.error ||
        "Unable to login. Please check your email and password.";

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsRegistering((current) => !current);

    setName("");
    setEmail("");
    setPassword("");
    setRole("user");
    setError("");
    setShowPassword(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4 py-6">

      <div className="w-full max-w-sm">

        {/* BRAND */}
        <div className="text-center mb-5">

          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md">
            <Shield size={22} />
          </div>

          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            CyberSense
          </h1>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Cybersecurity Intelligence Platform
          </p>

        </div>

        {/* MAIN CARD */}
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-5 shadow-lg dark:border-slate-800 dark:bg-slate-900">

          {/* TITLE */}
          <div className="mb-5">

            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {isRegistering
                ? "Create your account"
                : "Welcome back"}
            </h2>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isRegistering
                ? "Create a CyberSense user account."
                : "Sign in to continue to CyberSense."}
            </p>

          </div>

          {/* ERROR */}
          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 dark:border-red-900 dark:bg-red-950/30">

              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0 text-red-500"
              />

              <p className="text-xs leading-4 text-red-700 dark:text-red-300">
                {error}
              </p>

            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="space-y-4"
          >

            {/* NAME */}
            {isRegistering && (
              <div>

                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Full Name
                </label>

                <div className="relative">

                  <User
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    placeholder="Enter your name"
                    autoComplete="name"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />

                </div>

              </div>
            )}

            {/* EMAIL */}
            <div>

              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Email Address
              </label>

              <div className="relative">

                <Mail
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="email"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  placeholder="Enter your email"
                  autoComplete="email"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />

              </div>

            </div>

            {/* PASSWORD */}
            <div>

              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>

              <div className="relative">

                <Lock
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Enter your password"
                  autoComplete={
                    isRegistering
                      ? "new-password"
                      : "current-password"
                  }
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-10 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((current) => !current)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>

              </div>

            </div>

            {/* LOGIN ROLE */}
            {!isRegistering && (
              <div>

                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Login As
                </label>

                <div className="grid grid-cols-2 gap-2">

                  {/* USER */}
                  <button
                    type="button"
                    onClick={() => setRole("user")}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition ${
                      role === "user"
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                        : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950"
                    }`}
                  >

                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                        role === "user"
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800"
                      }`}
                    >
                      <User size={14} />
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        User
                      </p>

                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Standard access
                      </p>
                    </div>

                  </button>

                  {/* ADMIN */}
                  <button
                    type="button"
                    onClick={() => setRole("admin")}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition ${
                      role === "admin"
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                        : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950"
                    }`}
                  >

                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                        role === "admin"
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800"
                      }`}
                    >
                      <UserCog size={14} />
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        Administrator
                      </p>

                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Admin access
                      </p>
                    </div>

                  </button>

                </div>

              </div>
            )}

            {/* REMEMBER / FORGOT */}
            {!isRegistering && (
              <div className="flex items-center justify-between">

                <label className="flex cursor-pointer items-center gap-2">

                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) =>
                      setRememberMe(event.target.checked)
                    }
                    className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                  />

                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    Remember me
                  </span>

                </label>

                <button
                  type="button"
                  onClick={() =>
                    navigate("/forgot-password")
                  }
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  Forgot password?
                </button>

              </div>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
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

          {/* SWITCH */}
          <div className="mt-5 border-t border-slate-200 pt-4 text-center dark:border-slate-800">

            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isRegistering
                ? "Already have an account?"
                : "Don't have an account?"}
            </p>

            <button
              type="button"
              onClick={switchMode}
              className="mt-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              {isRegistering
                ? "Back to Login"
                : "Create a User Account"}
            </button>

          </div>

          {/* REGISTRATION NOTE */}
          {isRegistering && (
            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">

              <p className="text-[10px] leading-4 text-slate-500 dark:text-slate-400">
                New registrations create normal User accounts.
                Administrator accounts are created separately.
              </p>

            </div>
          )}

        </div>

        {/* FOOTER */}
        <p className="mt-4 text-center text-[10px] text-slate-400">
          CyberSense • Cybersecurity Intelligence Platform
        </p>

      </div>
    </div>
  );
};

export default LoginPage;