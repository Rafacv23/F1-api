"use client"

import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import { ArrowRight, Sparkles } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { FaGithub } from "react-icons/fa"
import { SiGoogledocs } from "react-icons/si"
import LatestRaceBanner, { type RaceBanner } from "./LatestRaceBanner"

export default function Hero({
  title,
  subtitle,
  badge,
  docsLabel,
  githubLabel,
  githubUrl,
  race,
}: {
  title: string
  subtitle: string
  badge: string
  docsLabel: string
  githubLabel: string
  githubUrl: string
  race?: RaceBanner
}) {
  const container = {
    hidden: {},
    show: {
      transition: { staggerChildren: 0.09, delayChildren: 0.05 },
    },
  }
  const item = {
    hidden: { opacity: 0, y: 22 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
    },
  }

  const heading = title.endsWith(".") ? (
    <>
      {title.slice(0, -1)}
      <span className="text-f1">.</span>
    </>
  ) : (
    title
  )

  return (
    <section className="relative flex w-full justify-center overflow-hidden px-6 pb-16 pt-36 sm:pt-40 lg:pb-24 lg:pt-44">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-f1/15 blur-3xl dark:bg-f1/20" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(100,116,139,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(100,116,139,0.08)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
      </div>

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="flex flex-col items-center text-center lg:items-start lg:text-left"
        >
          <motion.span
            variants={item}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm backdrop-blur dark:text-slate-300"
          >
            <Sparkles className="h-3.5 w-3.5 text-f1" aria-hidden />
            {badge}
          </motion.span>

          <motion.h1
            variants={item}
            className="mt-5 text-5xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-6xl lg:text-7xl"
          >
            {heading}
          </motion.h1>

          <motion.p
            variants={item}
            className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-slate-300 sm:text-xl"
          >
            {subtitle}
          </motion.p>

          <motion.div
            variants={item}
            className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start"
          >
            <Button asChild size="lg" className="gap-2">
              <Link href="/docs">
                <SiGoogledocs aria-hidden />
                {docsLabel}
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="gap-2">
              <Link
                href={githubUrl}
                target="_blank"
                rel="noreferrer"
                className="group"
              >
                <FaGithub aria-hidden />
                {githubLabel}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
          </motion.div>

          {race && (
            <motion.div variants={item} className="w-full">
              <LatestRaceBanner {...race} />
            </motion.div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto flex h-64 w-64 items-center justify-center sm:h-80 sm:w-80 lg:h-96 lg:w-96"
        >
          <motion.div
            aria-hidden
            className="absolute inset-0 rounded-full border border-dashed border-slate-300/80 dark:border-slate-700"
            animate={{ rotate: 360 }}
            transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
          />
          <div
            aria-hidden
            className="absolute inset-10 rounded-full bg-f1/15 blur-2xl"
          />
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          >
            <Image
              src="/logo.avif"
              width={500}
              height={500}
              alt="F1 API logo"
              priority
              className="relative h-44 w-44 rounded-full object-cover shadow-2xl ring-1 ring-black/5 sm:h-56 sm:w-56 lg:h-64 lg:w-64"
            />
          </motion.div>

          <span className="absolute -left-3 top-8 rounded-lg border border-border bg-background/90 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 shadow-md backdrop-blur dark:text-slate-300 sm:left-0">
            GET /api/current
          </span>
          <span className="absolute -right-1 bottom-10 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-600 shadow-md backdrop-blur dark:text-emerald-400 sm:right-0">
            200 OK
          </span>
        </motion.div>
      </div>
    </section>
  )
}
