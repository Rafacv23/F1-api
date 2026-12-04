"use client"

import { ApiReferenceReact } from "@scalar/api-reference-react"
import "@scalar/api-reference-react/style.css"
import { useTheme } from "next-themes"
import { useMemo } from "react"

export default function ApiReference() {
  const { resolvedTheme } = useTheme()

  const configuration = useMemo(
    () => ({
      url: "/openapi.yaml",
      layout: "modern" as const,
      showDeveloperTools: "never" as const,
      telemetry: false,
      darkMode: resolvedTheme === "dark",
      hideDarkModeToggle: true,
    }),
    [resolvedTheme]
  )

  return <ApiReferenceReact configuration={configuration} />
}
