'use client';

import { AuthButton } from '@/components/auth/auth-button';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Logo } from '@/components/ui/logo';

export function Header() {
  return (
    <header className="bg-surface shadow-sm border-b border-gray-400 dark:border-gray-200">
      <div className="container-page pb-0">
        <div className="flex flex-wrap justify-between items-center gap-x-4 pt-0.5 pb-1.5 sm:pb-0">
          <div className="flex items-center">
            <Logo className="h-5 w-auto" />
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AuthButton size="xs" />
          </div>
        </div>
      </div>
    </header>
  );
}
