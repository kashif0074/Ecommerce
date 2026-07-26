"use client";

import React, { useState, Suspense } from "react";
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
  Eye,
  EyeOff,
  Mail,
  Lock,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Loading from "./loading";
import { MarketingShell } from "@/components/marketing-shell";

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!identifier || !password) {
      setError("Please fill in all fields");
      return;
    }

    try {
      await login(identifier, password);
      await new Promise((resolve) => setTimeout(resolve, 100));
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  };

  return (
    <MarketingShell>
      <div className="relative z-10 flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-24">
        <Suspense fallback={<Loading />}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-135"
          >
            <div className="glass-card overflow-hidden border-border/60 shadow-lg">
              <div className="h-2 w-full bg-linear-to-r from-foreground to-muted-foreground" />

              <CardHeader className="space-y-6 pb-8 pt-10 text-center">
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="flex justify-center"
                >
                  <div className="group relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-4xl bg-zinc-950 shadow-2xl dark:bg-card">
                    <div className="absolute inset-0 opacity-0 blur-xl transition-opacity group-hover:opacity-100 bg-primary/25" />
                    <span className="relative z-10 text-3xl font-black text-white dark:text-foreground">
                      TI
                    </span>
                  </div>
                </motion.div>

                <div className="space-y-2">
                  <CardTitle
                    className="text-4xl font-black leading-tight tracking-tighter md:text-5xl"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    Welcome <br />
                    <span className="italic text-foreground">back</span>
                  </CardTitle>
                  <CardDescription className="text-base font-medium text-muted-foreground">
                    Sign in to your account
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent className="px-8 pb-10">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <AnimatePresence mode="wait">
                    {error ? (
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
                    ) : null}
                  </AnimatePresence>

                  <div className="space-y-2">
                    <label
                      htmlFor="identifier"
                      className="ml-1 text-sm font-semibold text-muted-foreground"
                    >
                      Email or phone number
                    </label>
                    <div className="group relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary">
                        <Mail className="h-5 w-5" />
                      </div>
                      <Input
                        id="identifier"
                        type="text"
                        placeholder="email@example.com or 03001234567"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        className="h-14 rounded-2xl border-border bg-background/80 pl-12 font-medium transition-all"
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="ml-1 flex items-center justify-between">
                      <label
                        htmlFor="password"
                        className="text-sm font-semibold text-muted-foreground"
                      >
                        Password
                      </label>
                      <Link
                        href="/forgot-password"
                        title="Reset your password"
                        className="text-sm font-semibold text-foreground hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="group relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary">
                        <Lock className="h-5 w-5" />
                      </div>
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-14 rounded-2xl border-border bg-background/80 pl-12 pr-12 font-medium transition-all"
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="group h-16 w-full rounded-2xl bg-foreground text-lg font-black text-background shadow-xl transition-all hover:scale-[1.02] hover:bg-foreground/90 active:scale-[0.98]"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-3">
                        <svg
                          className="h-5 w-5 animate-spin text-background"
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
                        Signing in...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        Sign in
                        <ChevronRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                      </span>
                    )}
                  </Button>

                  <div className="pt-4 text-center">
                    <p className="text-sm font-bold text-muted-foreground">
                      New here?{" "}
                      <Link
                        href="/signup"
                        className="italic text-foreground underline-offset-8 hover:underline"
                      >
                        Create an account
                      </Link>
                    </p>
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
              <div className="flex items-center gap-3 opacity-40 grayscale dark:opacity-50">
                <div className="h-1 w-12 rounded-full bg-foreground" />
                <Sparkles className="h-4 w-4 text-foreground" />
                <div className="h-1 w-12 rounded-full bg-foreground" />
              </div>
              <p className="text-xs font-medium text-muted-foreground">
                Your data is secure
              </p>
            </motion.div>
          </motion.div>
        </Suspense>
      </div>
    </MarketingShell>
  );
}
