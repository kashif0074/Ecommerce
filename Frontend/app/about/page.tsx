"use client";

import { MarketingShell } from "@/components/marketing-shell";
import { TrendingUp, Target, Users, Zap, Rocket, Globe } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

export default function AboutPage() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
    },
  };

  const values = [
    {
      icon: <TrendingUp className="h-6 w-6" />,
      title: "Innovation",
      description:
        "Constantly evolving our algorithms to provide the most accurate predictions.",
      gradient: "from-foreground to-muted-foreground",
    },
    {
      icon: <Target className="h-6 w-6" />,
      title: "Accuracy",
      description:
        "Delivering precise insights you can trust for critical business decisions.",
      gradient: "from-muted-foreground to-foreground",
    },
    {
      icon: <Users className="h-6 w-6" />,
      title: "Customer Focus",
      description:
        "Your success is our priority, with dedicated support every step of the way.",
      gradient: "from-foreground to-muted-foreground",
    },
    {
      icon: <Zap className="h-6 w-6" />,
      title: "Simplicity",
      description: "Complex analytics made simple and accessible for everyone.",
      gradient: "from-muted-foreground to-foreground",
    },
  ];

  return (
    <MarketingShell>
      <main className="relative z-10">
        <section className="w-full border-b border-border px-4 pb-20 pt-32 sm:px-6 lg:px-8">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="w-full text-center"
          >
            <motion.div variants={itemVariants} className="mb-6">
              <Badge className="rounded-full border border-border bg-foreground/5 px-4 py-1.5 font-bold tracking-wide text-foreground dark:bg-background/10 dark:text-foreground">
                Our Story
              </Badge>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              transition={{ duration: 0.6 }}
              className="mb-8 text-5xl font-black leading-[0.9] tracking-tighter md:text-8xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              WE PREDICT <br />
              <span className="gradient-text italic">THE FUTURE.</span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="mx-auto max-w-4xl text-xl font-medium leading-relaxed text-muted-foreground md:text-2xl"
            >
              Founded in 2024, TrendInsight was born from a simple observation:
              businesses were drowning in data but starving for insights.
            </motion.p>
          </motion.div>
        </section>

        <section className="w-full bg-muted/25 px-4 py-24 sm:px-6 lg:px-8">
          <div className="grid w-full items-center gap-16 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-8"
            >
              <h2
                className="text-4xl font-bold tracking-tight md:text-6xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Our Mission: <br />
                <span className="text-primary">Democratizing Data.</span>
              </h2>
              <p className="text-xl font-medium leading-relaxed text-muted-foreground">
                We believe that every business, regardless of size, should have
                access to powerful predictive analytics. Our platform leverages
                cutting-edge machine learning algorithms to analyze market
                trends, consumer behavior, and historical data to provide
                actionable insights.
              </p>

              <div className="flex flex-wrap gap-8 pt-4">
                <div className="flex flex-col">
                  <span className="text-4xl font-black text-foreground">
                    95%
                  </span>
                  <span className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                    Accuracy
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-4xl font-black text-foreground">
                    10K+
                  </span>
                  <span className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                    Users
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-4xl font-black text-foreground">
                    24/7
                  </span>
                  <span className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                    Insights
                  </span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="glass-card group relative overflow-hidden border-border/60 p-8 shadow-xl"
            >
              <div className="absolute -right-32 -top-32 h-64 w-64 blur-[100px] bg-foreground/8" />
              <Rocket className="relative mb-6 h-20 w-20 text-foreground transition-transform duration-500 group-hover:translate-x-2 group-hover:-translate-y-2" />
              <h3 className="mb-4 text-2xl font-bold">
                The Future is Predictive
              </h3>
              <p className="font-medium leading-relaxed text-muted-foreground">
                We&apos;re not just building software – we&apos;re building the
                future of e-commerce intelligence. Our platform processes
                millions of data points daily, continuously learning and
                improving.
              </p>
            </motion.div>
          </div>
        </section>

        <section className="w-full px-4 py-24 sm:px-6 lg:px-8">
          <div className="mb-16 text-center">
            <h2
              className="mb-4 text-4xl font-bold tracking-tight md:text-6xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Our Core Values
            </h2>
            <p className="text-xl font-medium text-muted-foreground">
              The principles that drive our innovation.
            </p>
          </div>

          <div className="grid w-full gap-8 md:grid-cols-2 lg:grid-cols-4">
            {values.map((v, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                whileHover={{ y: -10 }}
                className="glass-card group flex flex-col items-center border-border/60 p-8 text-center transition-all hover:border-primary/25"
              >
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-foreground text-background shadow-sm transition-transform group-hover:scale-110 dark:bg-background dark:text-foreground">
                  {v.icon}
                </div>
                <h3 className="mb-3 text-xl font-bold">{v.title}</h3>
                <p className="text-sm font-medium leading-relaxed text-muted-foreground">
                  {v.description}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        <section
          className="relative mx-auto mb-20 w-full overflow-hidden rounded-[3rem] border border-border px-4 py-24 text-white sm:px-6 lg:px-8 dark:from-card dark:via-background dark:to-muted/30 dark:text-foreground"
          style={{
            backgroundImage:
              "linear-gradient(135deg, rgb(9, 9, 9), rgb(17, 17, 17), rgb(9, 9, 9))",
          }}
        >
          <div className="absolute inset-0 blur-[120px] bg-white/5 dark:bg-foreground/5" />
          <div className="relative z-10 flex flex-col items-center justify-between gap-12 md:flex-row">
            <div className="max-w-2xl space-y-6">
              <h2
                className="text-4xl font-black tracking-tighter md:text-7xl dark:text-foreground"
                style={{ fontFamily: "var(--font-display)" }}
              >
                GLOBAL IMPACT. <br />
                <span className="text-white/85 dark:text-foreground">
                  SCALABLE FUTURE.
                </span>
              </h2>
              <p className="text-xl font-medium text-slate-400 dark:text-muted-foreground">
                Our insights reach across 50+ countries, helping brands of all
                sizes scale their operations with confidence.
              </p>
            </div>
            <div className="w-full md:w-auto">
              <div className="rounded-[2.5rem] border border-white/10 bg-white/5 p-12 backdrop-blur-xl dark:border-border dark:bg-card/80">
                <Globe className="h-24 w-24 animate-pulse text-white/85 dark:text-foreground" />
              </div>
            </div>
          </div>
        </section>
      </main>
    </MarketingShell>
  );
}
