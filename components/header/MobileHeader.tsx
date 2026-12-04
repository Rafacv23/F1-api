"use client"

import { SITE_NAME } from "@/lib/constants"
import { AlignJustify } from "lucide-react"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Button } from "@/components/ui/button"
import { searchOptions, themeToggle } from "@/components/header/headerData"
import { useState } from "react"
import { useTheme } from "next-themes"
import Link from "next/link"

export default function MobileHeader() {
  const [open, setOpen] = useState<boolean>(false)
  const { setTheme } = useTheme()

  return (
    <div className="flex lg:hidden">
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open menu"
            className="h-8 w-8 rounded-full text-muted-foreground"
          >
            <AlignJustify className="h-4 w-4" aria-hidden />
          </Button>
        </DrawerTrigger>
        <DrawerContent className="max-h-[85dvh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>{SITE_NAME}</DrawerTitle>
            <DrawerDescription>
              {SITE_NAME} API is a free and open-source API for Formula 1 data.
            </DrawerDescription>
          </DrawerHeader>
          <nav
            aria-label="Mobile navigation"
            className="flex-1 overflow-y-auto px-4 pb-8"
          >
            <div className="flex flex-col gap-5">
              {searchOptions.map((option) => (
                <div key={option.group}>
                  <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {option.group}
                  </p>
                  <div className="flex flex-col">
                    {option.links.map((link) => (
                      <Link
                        key={link.label}
                        href={link.href}
                        className="rounded-md px-2 py-2 text-base font-medium text-foreground transition-colors hover:bg-accent"
                        onClick={() => setOpen(false)}
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6">
              <p className="mb-1.5 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Theme
              </p>
              <div className="grid grid-cols-3 gap-2">
                {themeToggle(setTheme).map((button) => (
                  <button
                    key={button.label}
                    onClick={button.onclick}
                    className="flex items-center justify-center gap-1.5 rounded-md border border-border px-2 py-2 text-sm font-medium transition-colors hover:bg-accent"
                  >
                    <button.icon className="h-4 w-4" aria-hidden />
                    {button.label}
                  </button>
                ))}
              </div>
            </div>
          </nav>
        </DrawerContent>
      </Drawer>
    </div>
  )
}
