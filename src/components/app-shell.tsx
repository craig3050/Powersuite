"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, PanelLeft, Zap, ShieldAlert, Cable, Target } from 'lucide-react';

import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from './ui/button';
import { useState } from 'react';

const navItems = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/power-converter', label: 'Power Converter', icon: Zap },
    { href: '/fault-current', label: 'Fault Current', icon: ShieldAlert },
    { href: '/cable-calculation', label: 'Cable Calculation', icon: Cable },
    { href: '/power-factor-correction', label: 'PF Correction', icon: Target },
];

const titles: Record<string, {title: string, description?: string}> = {
    '/': { title: 'Home' },
    '/power-converter': { title: 'Power Converter', description: 'Convert between Kilowatts (kW) and Amperes (Amps).' },
    '/fault-current': { title: 'Fault Current', description: 'Calculate estimated fault current.' },
    '/cable-calculation': { title: 'Cable Calculation', description: 'Calculate required cable size.' },
    '/power-factor-correction': { title: 'Power Factor Correction', description: 'Calculate kVAr required for power factor correction.' },
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => {
    return pathname === path;
  };

  const currentTitle = titles[pathname] || { title: 'Page' };

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-60 flex-col border-r bg-background sm:flex">
        <nav className="flex flex-col gap-4 p-4 sm:gap-6 sm:py-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-semibold text-primary"
          >
            <Zap className="h-6 w-6" />
            <span>PowerSuite</span>
          </Link>
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
                <Button 
                    key={item.href}
                    asChild 
                    variant={isActive(item.href) ? 'secondary' : 'ghost'} 
                    className="justify-start gap-2"
                >
                <Link href={item.href}>
                    <item.icon className="h-5 w-5" />
                    {item.label}
                </Link>
                </Button>
            ))}
          </div>
        </nav>
      </aside>
      <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-60">
        <header className="sticky top-0 z-30 flex h-auto min-h-14 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button size="icon" variant="outline" className="sm:hidden">
                <PanelLeft className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="sm:max-w-xs">
               <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              <nav className="grid gap-6 text-lg font-medium">
                <Link
                  href="/"
                  className="flex items-center gap-2 text-lg font-semibold text-primary"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Zap className="h-6 w-6" />
                  <span className="sr-only">PowerSuite</span>
                </Link>
                {navItems.map((item) => (
                     <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-4 px-2.5 ${isActive(item.href) ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                        onClick={() => setMobileMenuOpen(false)}
                    >
                        <item.icon className="h-5 w-5" />
                        {item.label}
                    </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
           <div className="flex-1 py-2">
            <h1 className="text-lg font-semibold md:text-xl text-primary">
                {currentTitle.title}
            </h1>
            {currentTitle.description && (
                <p className="text-xs text-muted-foreground sm:text-sm">
                    {currentTitle.description}
                </p>
            )}
          </div>
        </header>
        <main className="flex flex-1 flex-col bg-muted/40 p-4 sm:p-0">
            {children}
        </main>
      </div>
    </div>
  );
}
