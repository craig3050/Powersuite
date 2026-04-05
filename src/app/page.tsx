"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export default function Home() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isAppInstalled, setIsAppInstalled] = useState(false);

  useEffect(() => {
    // Check if the app is running in standalone mode
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsAppInstalled(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) {
      // You could show a message here explaining how to install manually
      console.error("Install prompt not available");
      alert("To install, open your browser's menu and select 'Add to Home Screen' or 'Install App'.");
      return;
    }
    try {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstallPrompt(null);
        setIsAppInstalled(true);
      }
    } catch (error) {
      console.error("Installation prompt failed:", error);
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-2xl shadow-primary/10 border-border/50">
        <CardHeader>
          <CardTitle className="text-center text-4xl font-headline text-primary tracking-tight">
            Welcome
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center p-6 pt-2">
          <Image
            src="/logo.png"
            alt="App Logo"
            data-ai-hint="logo electric"
            width={229}
            height={229}
            className="h-56 w-56 rounded-full"
          />
          <p className="mt-4 text-center text-lg text-muted-foreground">
            Use the navigation buttons in the header to select a module.
          </p>
          <p className="mt-4 text-center text-lg text-muted-foreground">
            This app works offline! In Android or IOS just click share on your browser and 'Add to home screen'
          </p>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Disclaimer: The calculations are approximate for quick reference only - always check!
          </p>

          {!isAppInstalled && installPrompt && (
            <Button onClick={handleInstallClick} className="mt-6 w-full" size="lg">
                <Download className="mr-2 h-5 w-5" />
                Install App
            </Button>
          )}
        </CardContent>
        <CardFooter>
            <p className="w-full text-right text-xs text-muted-foreground">
                made by Craig Cuninghame
            </p>
        </CardFooter>
      </Card>
    </div>
  );
}
