"use client"

import * as React from "react"
import Link from "next/link"
import { ModeToggle } from "@/components/mode-toggle"
import { Button } from "@/components/ui/button"
import { Github, Info } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"

export function Navbar() {
    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container mx-auto flex h-14 items-center justify-between px-4">
                <Link href="/" className="flex items-center space-x-2">
                    <span className="font-bold text-lg">Wrixel</span>
                </Link>
                <nav className="flex items-center gap-2">
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" title="About & FAQ">
                                <Info className="h-5 w-5" />
                                <span className="sr-only">About & FAQ</span>
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
                            <DialogHeader>
                                <DialogTitle className="text-2xl font-bold">About Wrixel</DialogTitle>
                                <DialogDescription>
                                    Turn any article, tweet, or blog post into a viral, eye-catching social media poster in seconds.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="flex flex-col gap-4 py-4">
                                <section className="space-y-3">
                                    <h3 className="font-semibold text-lg flex items-center gap-2">
                                        💡 Help & FAQ
                                    </h3>
                                    <div className="space-y-4 text-sm">
                                        <div>
                                            <h4 className="font-medium text-foreground">How do I generate a poster?</h4>
                                            <p className="text-muted-foreground mt-1">Paste a valid URL from any public article or website into the home page input box and click Create. Wrixel uses AI to summarize it and generate stunning designs.</p>
                                        </div>
                                        <div>
                                            <h4 className="font-medium text-foreground">How do I edit text on my poster?</h4>
                                            <p className="text-muted-foreground mt-1">You can click directly on any text inside the poster preview area to edit it. The changes are applied instantly!</p>
                                        </div>
                                        <div>
                                            <h4 className="font-medium text-foreground">Can I change the aspect ratio?</h4>
                                            <p className="text-muted-foreground mt-1">Yes, open the <b>Config</b> panel (or hit the Settings tab on mobile) to switch between different standard social media dimensions such as 9:16 (Stories) or 1:1 (Square).</p>
                                        </div>
                                        <div>
                                            <h4 className="font-medium text-foreground">Is this tool free?</h4>
                                            <p className="text-muted-foreground mt-1">Wrixel is an open-source tool, running locally or on your own deployed instance.</p>
                                        </div>
                                    </div>
                                </section>
                                <div className="border-t pt-4">
                                    <a href="https://github.com/sarathscn/Wrixel" target="_blank" rel="noopener noreferrer" className="block w-full">
                                        <Button className="w-full gap-2">
                                            <Github className="h-4 w-4" /> View on GitHub
                                        </Button>
                                    </a>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>
                    <ModeToggle />
                </nav>
            </div>
        </header>
    )
}
