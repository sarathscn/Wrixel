"use client"

import * as React from "react"
import Link from "next/link"
import { ModeToggle } from "@/components/mode-toggle"

export function Navbar() {
    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container mx-auto flex h-14 items-center justify-between px-4">
                <Link href="/" className="flex items-center space-x-2">
                    <span className="font-bold text-lg">Wrixel</span>
                </Link>
                <nav className="flex items-center">
                    <ModeToggle />
                </nav>
            </div>
        </header>
    )
}
