import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import { BRAND_NAME, BRAND_DESCRIPTION } from '@/lib/brand';
import { ReactQueryProvider } from '@/components/providers/react-query-provider';
import { AuthProvider } from '@/components/auth/auth-provider';
import { ToastProvider } from '@/components/ui/toast-provider';
import { ProjectsProvider } from '@/components/providers/projects-provider';
import { AuthStateProvider } from '@/components/providers/auth-state-provider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: BRAND_NAME,
  description: BRAND_DESCRIPTION,
  icons: {
    icon: '/turing-icon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // The script below sets data-theme before React loads, so the attribute
    // never matches the server's markup.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Runs before first paint, so a dark page never flashes white. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={inter.className}>
        <ToastProvider>
          <AuthProvider>
            <AuthStateProvider>
              <ProjectsProvider>
                <ReactQueryProvider>{children}</ReactQueryProvider>
              </ProjectsProvider>
            </AuthStateProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
