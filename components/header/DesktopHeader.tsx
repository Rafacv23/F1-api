"use client"

import { Search } from "lucide-react"
import { FaGithub } from "react-icons/fa"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { searchOptions, themeToggle } from "@/components/header/headerData"
import { cn } from "@/lib/utils"
import Link from "next/link"

export default function DesktopHeader() {
  const [open, setOpen] = useState<boolean>(false)
  const { setTheme } = useTheme()

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "j" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((open) => !open)
      }
    }

    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  return (
    <div id="header-end" className="hidden items-center gap-1.5 lg:flex">
      <Button
        onClick={() => setOpen(true)}
        variant="outline"
        size="sm"
        aria-label="Search documentation"
        className="h-8 gap-1.5 rounded-full border-border bg-transparent px-3 text-xs font-normal text-muted-foreground hover:text-foreground"
      >
        <Search className="h-3.5 w-3.5" aria-hidden />
        <span>Search</span>
        <kbd className="pointer-events-none ml-1 hidden h-4 items-center rounded border bg-muted px-1 font-mono text-[10px] font-medium xl:flex">
          <span className="text-[11px]">⌘</span>J
        </kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Type a command or search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          {searchOptions.map((option) => (
            <CommandGroup key={option.group} heading={option.group}>
              {option.links.map((link) => (
                <CommandItem key={link.label}>
                  <Link
                    href={link.href}
                    className="flex w-full items-center gap-2"
                    onClick={() => setOpen(false)}
                  >
                    <link.icon />
                    {link.label}
                  </Link>
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
          <CommandSeparator />
          <CommandGroup key={"theme"} heading="Theme">
            {themeToggle(setTheme).map((button) => (
              <CommandItem key={button.label}>
                <button
                  onClick={button.onclick}
                  className="flex w-full items-center gap-2"
                >
                  <button.icon />
                  {button.label}
                </button>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
      <Link
        href={"https://github.com/rafacv23/f1-api"}
        target="_blank"
        rel="noreferrer"
        title="View the source code on GitHub"
        aria-label="View the source code on GitHub"
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "h-8 w-8 rounded-full text-muted-foreground"
        )}
      >
        <FaGithub className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  )
}
