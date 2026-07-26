"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Phone,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { MarketingShell } from "@/components/marketing-shell";

export default function SignupPage() {
  const router = useRouter();
  const { signup, isLoading } = useAuth();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    contactNumber: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (
      !formData.name ||
      !formData.contactNumber ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError("Please fill in all required fields");
      return;
    }

    const contactRegex = /^\+?[0-9\s-]{7,20}$/;
    if (!contactRegex.test(formData.contactNumber)) {
      setError("Please enter a valid contact number");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      await signup(
        formData.contactNumber,
        formData.password,
        formData.name,
        formData.email || undefined,
      );
      router.push("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    }
  };

  const passwordStrength = formData.password.length;
  const isStrong = passwordStrength >= 8;
  const hasMixed =
    /[a-z]/.test(formData.password) &&
    /[A-Z]/.test(formData.password) &&
    /\d/.test(formData.password);

  return (
    <MarketingShell>
      <div className="relative z-10 flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-175"
        >
          <div className="glass-card overflow-hidden border-border/60 shadow-lg">
            <div className="h-2 w-full bg-linear-to-r from-foreground to-muted-foreground" />

            <CardHeader className="space-y-6 pt-10 pb-8 text-center">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex justify-center"
              >
                <div className="group relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-4xl bg-zinc-950 shadow-2xl dark:bg-card">
                  <div className="absolute inset-0 opacity-0 blur-xl transition-opacity group-hover:opacity-100 bg-foreground/20" />
                  <ShieldCheck className="relative z-10 h-10 w-10 text-white dark:text-foreground" />
                </div>
              </motion.div>

              <div className="space-y-2">
                <CardTitle
                  className="text-4xl md:text-5xl font-black tracking-tighter leading-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Create <br />
                  <span className="italic text-foreground">your account</span>
                </CardTitle>
                <CardDescription className="text-base font-medium text-muted-foreground/70">
                  Sign up to track trends and see what sells
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="pb-10 px-8">
              <form onSubmit={handleSubmit} className="space-y-5">
                <AnimatePresence mode="wait">
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="flex items-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/10 p-4"
                    >
                      <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
                      <span className="text-sm font-bold text-destructive">
                        {error}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label
                      htmlFor="name"
                      className="text-sm font-semibold text-muted-foreground/80 ml-1"
                    >
                      Your name
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                        <User className="h-5 w-5" />
                      </div>
                      <Input
                        id="name"
                        name="name"
                        type="text"
                        placeholder="John Doe"
                        value={formData.name}
                        onChange={handleChange}
                        className="h-14 rounded-2xl border-border bg-background/80 pl-12 font-medium transition-all"
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="email"
                      className="text-sm font-semibold text-muted-foreground/80 ml-1"
                    >
                      Email{" "}
                      <span className="text-muted-foreground/60 font-normal normal-case">
                        (optional)
                      </span>
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                        <Mail className="h-5 w-5" />
                      </div>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="you@domain.com"
                        value={formData.email}
                        onChange={handleChange}
                        className="h-14 rounded-2xl border-border bg-background/80 pl-12 font-medium transition-all"
                        disabled={isLoading}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="contactNumber"
                    className="text-sm font-semibold text-muted-foreground/80 ml-1"
                  >
                    Phone number
                  </label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                      <Phone className="h-5 w-5" />
                    </div>
                    <Input
                      id="contactNumber"
                      name="contactNumber"
                      type="tel"
                      placeholder="+92 300 1234567"
                      value={formData.contactNumber}
                      onChange={handleChange}
                      className="h-14 rounded-2xl border-border bg-background/80 pl-12 font-medium transition-all"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="password"
                    className="text-sm font-semibold text-muted-foreground/80 ml-1"
                  >
                    Password
                  </label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                      <Lock className="h-5 w-5" />
                    </div>
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••••••"
                      value={formData.password}
                      onChange={handleChange}
                      className="h-14 rounded-2xl border-border bg-background/80 pl-12 pr-12 font-medium transition-all"
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>

                  {formData.password && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-2 pt-2 px-1"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                        <span>Password strength</span>
                        <span
                          className={
                            isStrong && hasMixed
                              ? "text-foreground"
                              : "text-muted-foreground"
                          }
                        >
                          {isStrong && hasMixed
                            ? "Strong"
                            : isStrong
                              ? "Okay"
                              : "Weak"}
                        </span>
                      </div>
                      <div className="flex gap-1.5 h-1.5">
                        <div
                          className={`flex-1 rounded-full transition-all duration-700 ${passwordStrength > 0 ? (isStrong ? "bg-foreground" : "bg-muted-foreground/60") : "bg-muted"}`}
                        />
                        <div
                          className={`flex-1 rounded-full transition-all duration-700 ${passwordStrength >= 8 ? (hasMixed ? "bg-foreground" : "bg-muted-foreground/60") : "bg-muted"}`}
                        />
                        <div
                          className={`flex-1 rounded-full transition-all duration-700 ${isStrong && hasMixed ? "bg-foreground" : "bg-muted"}`}
                        />
                      </div>
                    </motion.div>
                  )}
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="confirmPassword"
                    className="text-sm font-semibold text-muted-foreground/80 ml-1"
                  >
                    Confirm password
                  </label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                      <Check className="h-5 w-5" />
                    </div>
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••••••"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      className="h-14 rounded-2xl border-border bg-background/80 pl-12 font-medium transition-all"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="group h-16 w-full rounded-2xl bg-foreground text-lg font-black text-background shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98] hover:bg-foreground/90"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-3">
                        <svg
                          className="animate-spin h-5 w-5 text-white"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                            fill="none"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                        Creating account...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        Create account
                        <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                      </span>
                    )}
                  </Button>

                  <div className="mt-8 text-center text-sm font-bold text-muted-foreground">
                    Already have an account?{" "}
                    <Link
                      href="/login"
                      className="italic text-foreground underline-offset-8 hover:underline"
                    >
                      Sign in
                    </Link>
                  </div>
                </div>
              </form>
            </CardContent>
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="mt-12 flex flex-col items-center gap-4"
          >
            <div className="flex items-center justify-center gap-6 opacity-40 grayscale dark:opacity-50">
              <div className="h-px w-8 rounded-full bg-foreground" />
              <Sparkles className="h-4 w-4 text-foreground" />
              <div className="h-px w-8 rounded-full bg-foreground" />
            </div>
            <p className="text-xs font-medium text-muted-foreground">
              Your data stays private and secure
            </p>
          </motion.div>
        </motion.div>
      </div>
    </MarketingShell>
  );
}
