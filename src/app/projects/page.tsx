import { Suspense } from 'react';
import { ProjectsPageClient } from './projects-page-client';

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={<div className="p-8 text-center">Loading projects...</div>}
    >
      <ProjectsPageClient />
    </Suspense>
  );
}
