"use client"

import { Button } from "@/components/ui/button"
import { CURRENT_YEAR } from "@/lib/constants"
import { Check, Copy, ExternalLink } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

const COMMAND = "curl https://f1api.dev/api/current"

export default function QuickStart({
  title,
  subtitle,
  copy,
  copied,
  endpoint,
}: {
  title: string
  subtitle: string
  copy: string
  copied: string
  endpoint: string
}) {
  const [isCopied, setIsCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(COMMAND)
      setIsCopied(true)
      window.setTimeout(() => setIsCopied(false), 2000)
    } catch {
      // Clipboard access can be blocked; the command stays selectable.
    }
  }

  return (
    <section aria-labelledby="quickstart-title" className="w-full">
      <div className="grid items-center gap-8 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 to-white p-8 shadow-sm dark:border-slate-800 dark:from-slate-950 dark:to-black sm:p-10 lg:grid-cols-2">
        <div>
          <h2
            id="quickstart-title"
            className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl"
          >
            {title}
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
            {subtitle}
          </p>
          <Button asChild variant="link" className="mt-4 gap-1 px-0">
            <Link href="/api/current" target="_blank" rel="noreferrer">
              {endpoint}
              <ExternalLink className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
            <div className="flex gap-1.5" aria-hidden>
              <span className="h-2.5 w-2.5 rounded-full bg-f1" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-7 gap-1.5 px-2 text-xs text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {isCopied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden />
              )}
              {isCopied ? copied : copy}
            </Button>
          </div>
          <pre className="overflow-x-auto p-4 text-sm leading-relaxed text-slate-100">
            <code>
              <span className="text-emerald-400">curl</span>{" "}
              <span className="text-slate-300">
                https://f1api.dev/api/current
              </span>
              {"\n\n"}
              <span className="text-slate-500">{"{"}</span>
              {"\n  "}
              <span className="text-sky-300">&quot;api&quot;</span>
              <span className="text-slate-500">: </span>
              <span className="text-amber-300">
                &quot;https://f1api.dev&quot;
              </span>
              <span className="text-slate-500">,</span>
              {"\n  "}
              <span className="text-sky-300">&quot;season&quot;</span>
              <span className="text-slate-500">: </span>
              <span className="text-f1">{CURRENT_YEAR}</span>
              <span className="text-slate-500">,</span>
              {"\n  "}
              <span className="text-sky-300">&quot;races&quot;</span>
              <span className="text-slate-500">: [ ... ]</span>
              {"\n"}
              <span className="text-slate-500">{"}"}</span>
            </code>
          </pre>
        </div>
      </div>
    </section>
  )
}
