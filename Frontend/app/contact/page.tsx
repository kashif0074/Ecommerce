"use client";

import { MarketingShell } from "@/components/marketing-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Mail,
  Phone,
  MapPin,
  Send,
  MessageSquare,
  Globe,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setSubmitted(true);
    setIsSubmitting(false);
    setFormData({ name: "", email: "", subject: "", message: "" });
    setTimeout(() => setSubmitted(false), 5000);
  };

  const contactInfo = [
    {
      icon: <Mail className="h-6 w-6" />,
      title: "Email",
      details: ["support@trendinsight.ai", "sales@trendinsight.ai"],
      gradient: "from-foreground to-muted-foreground",
    },
    {
      icon: <Phone className="h-6 w-6" />,
      title: "Phone",
      details: ["+1 (555) 000-TREND", "Mon-Fri, 9am-6pm EST"],
      gradient: "from-muted-foreground to-foreground",
    },
    {
      icon: <MapPin className="h-6 w-6" />,
      title: "Office",
      details: ["123 Predictive Plaza", "San Francisco, CA 94105"],
      gradient: "from-foreground to-muted-foreground",
    },
  ];

  return (
    <MarketingShell>
      <main className="relative z-10 px-4 pb-24 pt-32 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-20 text-center"
        >
          <Badge className="mb-6 rounded-full border border-border bg-foreground/5 px-4 py-1.5 font-bold tracking-wide text-foreground dark:bg-background/10 dark:text-foreground">
            Get In Touch
          </Badge>
          <h1
            className="mb-8 text-5xl font-black leading-[0.9] tracking-tighter md:text-8xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            LET&apos;S START A <br />
            <span className="gradient-text italic">CONVERSATION.</span>
          </h1>
          <p className="mx-auto max-w-3xl text-xl font-medium leading-relaxed text-muted-foreground md:text-2xl">
            Have questions about the algorithm? Need a custom enterprise plan?
            We&apos;re here to help you dominate the market.
          </p>
        </motion.div>

        <div className="grid w-full gap-12 lg:grid-cols-5">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="h-full lg:col-span-3"
          >
            <div className="glass-card relative h-full overflow-hidden border-border/60 p-8 shadow-2xl md:p-12">
              <div className="absolute -left-32 -top-32 h-64 w-64 blur-[100px] bg-primary/10" />

              <AnimatePresence mode="wait">
                {submitted ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex h-125 flex-col items-center justify-center text-center"
                  >
                    <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-foreground/10 dark:bg-background/10">
                      <Sparkles className="h-10 w-10 text-foreground dark:text-foreground" />
                    </div>
                    <h3 className="mb-4 text-3xl font-bold">
                      Transmission Received
                    </h3>
                    <p className="max-w-md font-medium text-muted-foreground">
                      Thank you for reaching out. An intelligence specialist
                      will contact you shortly.
                    </p>
                    <Button
                      variant="outline"
                      className="mt-8 rounded-xl border-border px-8"
                      onClick={() => setSubmitted(false)}
                    >
                      Send Another Message
                    </Button>
                  </motion.div>
                ) : (
                  <motion.div key="form" className="relative z-1 space-y-8">
                    <div className="mb-2 flex items-center gap-4">
                      <MessageSquare className="h-6 w-6 text-primary" />
                      <h3 className="text-2xl font-bold">Send us a Message</h3>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="grid gap-6 md:grid-cols-2">
                        <div className="space-y-3">
                          <label
                            htmlFor="name"
                            className="text-xs font-black uppercase tracking-widest text-muted-foreground"
                          >
                            Your Name
                          </label>
                          <Input
                            id="name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="John Doe"
                            required
                            className="h-14 rounded-xl border-border bg-background/80 font-medium"
                          />
                        </div>

                        <div className="space-y-3">
                          <label
                            htmlFor="email"
                            className="text-xs font-black uppercase tracking-widest text-muted-foreground"
                          >
                            Email Address
                          </label>
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="you@example.com"
                            required
                            className="h-14 rounded-xl border-border bg-background/80 font-medium"
                          />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <label
                          htmlFor="subject"
                          className="text-xs font-black uppercase tracking-widest text-muted-foreground"
                        >
                          Subject
                        </label>
                        <Input
                          id="subject"
                          name="subject"
                          value={formData.subject}
                          onChange={handleChange}
                          placeholder="How can we help?"
                          required
                          className="h-14 rounded-xl border-border bg-background/80 font-medium"
                        />
                      </div>

                      <div className="space-y-3">
                        <label
                          htmlFor="message"
                          className="text-xs font-black uppercase tracking-widest text-muted-foreground"
                        >
                          Message
                        </label>
                        <Textarea
                          id="message"
                          name="message"
                          value={formData.message}
                          onChange={handleChange}
                          placeholder="Tell us more about your inquiry..."
                          rows={6}
                          required
                          className="resize-none rounded-xl border-border bg-background/80 p-4 font-medium"
                        />
                      </div>

                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="h-16 w-full rounded-xl bg-foreground text-lg font-black text-background shadow-xl transition-all hover:scale-[1.02] hover:bg-foreground/90"
                      >
                        {isSubmitting ? (
                          "TRANSMITTING..."
                        ) : (
                          <>
                            <Send className="mr-3 h-5 w-5" />
                            SECURE SEND
                          </>
                        )}
                      </Button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-6 lg:col-span-2"
          >
            {contactInfo.map((info, i) => (
              <motion.div
                key={i}
                whileHover={{ x: 10 }}
                className="glass-card group flex items-start gap-6 border-border/60 p-8 transition-all"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-border bg-foreground text-background shadow-sm transition-transform group-hover:scale-110 dark:bg-background dark:text-foreground">
                  {info.icon}
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold">{info.title}</h3>
                  {info.details.map((detail, idx) => (
                    <p
                      key={idx}
                      className="text-sm font-medium leading-relaxed text-muted-foreground"
                    >
                      {detail}
                    </p>
                  ))}
                </div>
              </motion.div>
            ))}

            <div className="relative mt-12 overflow-hidden rounded-2xl border border-border bg-linear-to-br from-foreground to-muted-foreground p-8 text-background shadow-2xl dark:from-background dark:to-card dark:text-foreground">
              <div className="absolute -right-16 -top-16 h-32 w-32 blur-[50px] bg-white/10 dark:bg-foreground/10" />
              <div className="relative z-10 space-y-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 dark:bg-foreground/10">
                  <Globe className="h-6 w-6 animate-pulse text-background dark:text-foreground" />
                </div>
                <h3
                  className="text-2xl font-bold leading-tight tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Need Immediate Strategic Help?
                </h3>
                <p className="text-sm font-medium leading-relaxed text-background/85 dark:text-muted-foreground">
                  Join our Priority Access tier for instant responses and a
                  dedicated growth manager.
                </p>
                <Button
                  asChild
                  className="h-12 w-full rounded-xl bg-white font-black text-foreground hover:bg-white/90 dark:bg-background dark:text-foreground"
                >
                  <a href="mailto:sales@trendinsight.ai?subject=Priority%20Access">
                    UPGRADE NOW
                  </a>
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </MarketingShell>
  );
}
