"use client"

import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, X } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

export type RaceBanner = {
  message: string
  link: string
  cta: string
  dismiss: string
}

export default function LatestRaceBanner({
  message,
  link,
  cta,
  dismiss,
}: RaceBanner) {
  const [open, setOpen] = useState(true)

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0, marginTop: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 flex w-full max-w-xl items-center gap-3 rounded-xl border border-f1/30 bg-f1/5 px-4 py-3 text-left dark:border-f1/40 dark:bg-f1/10"
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-f1 opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-f1" />
          </span>
          <p className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200">
            {message}
          </p>
          <Link
            href={link}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-f1 hover:underline"
          >
            {cta}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={dismiss}
            className="shrink-0 rounded-md p-1 text-slate-500 transition hover:bg-black/5 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
