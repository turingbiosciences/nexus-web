'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';
import { LoadingCard } from '@/components/ui/loading-card';
import { useAuthState } from '@/components/providers/auth-state-provider';
import { useProjects } from '@/components/providers/projects-provider';
import { ProjectManager } from '@/components/projects/project-manager';

export function ProjectsPageClient() {
  const { isAuthenticated, authLoading } = useAuthState();
  const { loading, error } = useProjects();
  const openName = useSearchParams().get('project') ?? undefined;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      <main className="container-page py-8 flex-1">
        {authLoading || loading ? (
          <LoadingCard />
        ) : !isAuthenticated ? (
          <SignInPrompt />
        ) : (
          <>
            <Link
              href="/"
              className="inline-flex items-center text-sm text-brand-600 hover:underline"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Dashboard
            </Link>
            {error ? (
              <div className="alert-error mt-4 text-sm text-red-700">
                Projects could not be loaded: {error.message}
              </div>
            ) : (
              <ProjectManager openName={openName} />
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
