"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MarketingShell } from "@/components/marketing-shell";
import Link from "next/link";
import { motion } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import {
  TrendingUp,
  Zap,
  ArrowRight,
  Sparkles,
  LineChart as LineChartIcon,
  Brain,
  ChevronDown,
} from "lucide-react";

export default function HomePage() {
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("message") === "admin-required") {
      toast.info("Admin access required", {
        description: "The dashboard is only available to administrators.",
      });
      window.history.replaceState({}, "", "/");
    }
  }, [searchParams]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    },
  };

  const features = [
    {
      icon: <Brain className="h-8 w-8" />,
      title: "AI Predictions",
      description:
        "Advanced machine learning models forecast market trends with surgical precision.",
      gradient: "from-foreground to-muted-foreground",
      delay: 0.1,
    },
    {
      icon: <LineChartIcon className="h-8 w-8" />,
      title: "Real-Time Data",
      description:
        "Live visualization and metrics update every second for deep market insight.",
      gradient: "from-muted-foreground to-foreground",
      delay: 0.2,
    },
    {
      icon: <Zap className="h-8 w-8" />,
      title: "Smart Sync",
      description:
        "Seamlessly integrate with your store data for automated trend detection.",
      gradient: "from-foreground to-muted-foreground",
      delay: 0.3,
    },
  ];

  const stats = [
    { value: "89.2%", label: "Accuracy" },
    { value: "10K+", label: "Professionals" },
    { value: "2.5M+", label: "Analyzed" },
    { value: "24/7", label: "Intelligence" },
  ];

  return (
    <MarketingShell>
      {/* Hero Section */}
      <section className="full-section relative overflow-hidden pt-32 lg:pt-0">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="z-10 w-full px-4 text-center sm:px-6 lg:px-8"
        >
          <motion.div variants={itemVariants} className="mb-6">
            <Badge className="rounded-full border-primary/15 bg-primary/10 px-4 py-1.5 font-bold tracking-wide text-primary transition-colors hover:bg-primary/15">
              <Sparkles className="mr-2 h-3.5 w-3.5" />
              Next-Gen Commerce Intelligence
            </Badge>
          </motion.div>

          <motion.div variants={itemVariants} className="space-y-6">
            <h1
              className="text-6xl font-extrabold leading-[0.85] tracking-tighter sm:text-8xl lg:text-[10rem]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              <span className="gradient-text transition-all duration-700">
                PREDICT
              </span>
              <br />
              <span className="italic text-foreground">FUTURE</span>
              <span className="gradient-text-alt ml-2 font-black tracking-[-0.05em]">
                SALES.
              </span>
            </h1>
            <p className="mx-auto mt-8 max-w-4xl text-lg font-medium leading-relaxed text-muted-foreground sm:text-2xl">
              The world&apos;s most advanced AI engine for forecasting
              e-commerce trends and optimizing inventory before the market
              moves.
            </p>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="flex flex-col items-center justify-center gap-6 pt-12 sm:flex-row"
          >
            <Link href="/signup">
              <Button
                size="lg"
                className="group h-16 rounded-2xl bg-foreground px-12 font-bold text-background shadow-2xl shadow-foreground/10 transition-all duration-300 hover:scale-105"
              >
                Launch Platform
                <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button
                variant="outline"
                className="h-16 rounded-2xl border-border px-10 font-bold transition-all hover:bg-accent"
              >
                View Live Demo
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 1 }}
            className="absolute bottom-10 left-1/2 flex -translate-x-1/2 cursor-pointer flex-col items-center gap-2"
            onClick={() =>
              window.scrollTo({ top: window.innerHeight, behavior: "smooth" })
            }
          >
            <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-muted-foreground">
              Explore
            </span>
            <motion.div
              animate={{ y: [0, 5, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <ChevronDown className="h-4 w-4 text-primary" />
            </motion.div>
          </motion.div>
        </motion.div>
      </section>

      {/* Stats */}
      <section className="relative z-10 w-full border-y border-border bg-background/50 px-4 py-12 backdrop-blur-sm sm:px-6 lg:px-8">
        <div className="flex w-full flex-wrap justify-between gap-12 px-2">
          {stats.map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
              className="flex flex-col gap-1"
            >
              <span
                className="gradient-text text-4xl font-extrabold tracking-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {stat.value}
              </span>
              <span className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/60">
                {stat.label}
              </span>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="full-section w-full bg-muted/30 px-4 sm:px-6 lg:px-8"
      >
        <div className="grid w-full items-center gap-20 lg:grid-cols-2">
          <div className="space-y-12">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <Badge className="rounded-full border border-border bg-foreground/5 px-4 py-1.5 font-bold text-foreground dark:bg-background/10 dark:text-foreground">
                The Science
              </Badge>
              <h2
                className="text-5xl font-bold leading-[0.9] tracking-tight sm:text-7xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Proprietary AI <br />
                <span className="text-primary">Deep Learning.</span>
              </h2>
              <p className="max-w-lg text-xl font-medium leading-relaxed text-muted-foreground">
                We&apos;ve spent 5 years perfecting algorithms that analyze over
                500M data points daily to pinpoint emerging consumer shifts
                before your competitors.
              </p>
            </motion.div>

            <div className="grid gap-6">
              {features.map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  whileHover={{ x: 10 }}
                  transition={{ delay: f.delay }}
                  viewport={{ once: true }}
                  className="glass-card group flex cursor-default items-center gap-6 border-border/60 p-6"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-border bg-foreground text-background shadow-sm transition-transform group-hover:scale-110 dark:bg-background dark:text-foreground">
                    {f.icon}
                  </div>
                  <div>
                    <h3 className="mb-1 text-lg font-bold">{f.title}</h3>
                    <p className="text-sm font-medium text-muted-foreground">
                      {f.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, rotate: 2 }}
            whileInView={{ opacity: 1, rotate: 0 }}
            viewport={{ once: true }}
            className="relative hidden lg:block"
          >
            <div
              className="absolute -inset-10 rounded-[5rem] opacity-50 blur-3xl dark:from-foreground/8"
              style={{
                backgroundImage:
                  "linear-gradient(135deg, rgba(28, 28, 28, 0.12), rgba(92, 92, 92, 0.06), transparent)",
              }}
            />
            <div className="glass-card overflow-hidden rounded-[3rem] border-border/60 p-4 shadow-lg">
              <div
                className="relative flex items-center justify-center overflow-hidden bg-zinc-950 text-white dark:bg-card dark:text-foreground"
                style={{ aspectRatio: "4 / 3", borderRadius: "2rem" }}
              >
                <div className="absolute inset-0 -top-1/2 blur-[100px] bg-white/5 dark:bg-foreground/10" />
                <TrendingUp
                  className="relative h-32 w-32 animate-pulse text-white dark:text-foreground"
                  style={{ zIndex: 1 }}
                />
                <div className="absolute bottom-8 left-8 right-8 flex items-end justify-between">
                  <div className="space-y-2">
                    <div className="h-4 w-32 animate-pulse rounded-full bg-white/20 dark:bg-foreground/15" />
                    <div className="h-4 w-24 animate-pulse rounded-full bg-white/10 dark:bg-foreground/10" />
                  </div>
                  <div className="h-12 w-12 rounded-xl border border-white/15 bg-white/15 dark:border-border dark:bg-foreground" />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section
        className="full-section relative w-full overflow-hidden border-t border-border px-4 text-white sm:px-6 lg:px-8 dark:from-card dark:via-background dark:to-muted/40 dark:text-foreground"
        style={{
          borderTopLeftRadius: "2rem",
          borderTopRightRadius: "2rem",
          backgroundImage:
            "linear-gradient(180deg, rgb(9, 9, 9), rgb(17, 17, 17), rgb(9, 9, 9))",
        }}
      >
        <div
          className="absolute inset-0 opacity-40 dark:to-foreground/5"
          style={{
            backgroundImage:
              "linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.05))",
          }}
        />
        <div className="relative z-10 w-full space-y-12 text-center">
          <motion.h2
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-6xl font-black tracking-tighter sm:text-9xl dark:text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          >
            JOIN THE <br />
            <span className="italic text-primary dark:text-primary">
              ELITE.
            </span>
          </motion.h2>
          <p className="mx-auto max-w-3xl text-xl font-medium leading-relaxed text-slate-400 dark:text-muted-foreground">
            Stop guessing. Start knowing. Join 10,000+ top-tier e-commerce
            experts using TrendInsight to dominate their niche.
          </p>
          <div className="flex flex-wrap justify-center gap-6 pt-10">
            <Link href="/signup">
              <Button
                size="lg"
                className="h-20 bg-white px-16 text-xl font-black text-zinc-950 shadow-[0_20px_50px_rgba(255,255,255,0.2)] transition-all hover:bg-slate-200 dark:bg-background dark:text-foreground dark:hover:bg-background/90"
                style={{ borderRadius: "2rem" }}
              >
                GET ACCESS NOW
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
