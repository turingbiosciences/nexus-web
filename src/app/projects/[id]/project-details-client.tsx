'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
// Use projects provider for dynamic state
import { useProjects } from '@/components/providers/projects-provider';
import { useAuthState } from '@/components/providers/auth-state-provider';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';
import { LoadingCard } from '@/components/ui/loading-card';
import { Button } from '@/components/ui/button';
import { ProjectResultsTab } from '@/components/projects/project-results-tab';
import { ProjectActivityTab } from '@/components/projects/project-activity-tab';
import { ProjectDatasetsTab } from '@/components/projects/project-datasets-tab';
import { ProjectSettingsTab } from '@/components/projects/project-settings-tab';
import { ProjectHeaderCard } from '@/components/projects/project-header-card';
import {
  RunModelModal,
  type RunRequest,
} from '@/components/projects/run-model-modal';
import { RunHistorySection } from '@/components/projects/run-history-section';
import { JobProgressCard } from '@/components/projects/job-progress-card';
import { ArrowLeft } from 'lucide-react';
import { useToast } from '@/components/ui/toast-provider';
import { authFetch } from '@/lib/auth-fetch';
import { useResults } from '@/lib/queries/results';
import { useRuns } from '@/lib/queries/runs';
import { newRunPrefill, rerunPrefill } from '@/lib/run-history';
import { useJobStatus } from '@/hooks/use-job-status';
import { getApiBaseUrl } from '@/lib/api/get-api-base';
import { Job } from '@/types/job';
import { RunPrefill } from '@/types/run';
import { getParentName } from '@/lib/project-tree';
import { IS_MOCK } from '@/config/flags';
import { useActiveJobPersistence } from '@/hooks/use-active-job-persistence';

interface ProjectDetailsClientProps {
  projectId: string;
}

export function ProjectDetailsClient({ projectId }: ProjectDetailsClientProps) {
  const router = useRouter();
  const { isAuthenticated, authLoading } = useAuthState();
  const { push: pushToast } = useToast();
  const [activeTab, setActiveTab] = useState<
    'overview' | 'activity' | 'datasets' | 'settings'
  >('overview');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isRunModalOpen, setIsRunModalOpen] = useState(false);
  const [runPrefill, setRunPrefill] = useState<RunPrefill | null>(null);

  // Use custom hook for persistence
  const { activeJobId, setJobId, clearJobId } =
    useActiveJobPersistence(projectId);

  const {
    getProjectById,
    updateProject,
    deleteProject,
    loading: projectsLoading,
    projects,
  } = useProjects();
  const project = getProjectById(projectId);
  const parentName = project ? getParentName(project) : null;

  // Fetch results to get the latest result date (first item of the first page)
  const resultsQuery = useResults(projectId);
  const latestResult = resultsQuery.data?.pages[0]?.results[0];

  const runsQuery = useRuns(projectId);
  const { refetch: refetchRuns } = runsQuery;

  // Callbacks for job completion - defined before useJobStatus
  const handleJobComplete = useCallback(
    (completedJob: Job) => {
      pushToast({
        title: 'Training Complete!',
        description: `Model ${completedJob.best_model || 'trained'} successfully. Refreshing results...`,
        variant: 'default',
      });
      // Refresh results after job completes
      resultsQuery.refetch();
      setIsRunning(false);
      // Auto-clear the persisted job so the progress card disappears on reload
      clearJobId();
    },
    [pushToast, resultsQuery, clearJobId]
  );

  const handleJobError = useCallback(
    (error: string) => {
      // Only clear the job after all retries are exhausted (final failure
      // message). Intermediate retry errors ("Connection lost - please refresh")
      // are not matched here so a transient network hiccup does not discard an
      // active job. Terminal completion also closes the EventSource cleanly in
      // the hook, so this path mainly handles stale localStorage job IDs.
      const isConnectionError = /maximum retries/i.test(error);
      if (isConnectionError) {
        setIsRunning(false);
        clearJobId();
        return;
      }
      pushToast({
        title: 'Training Failed',
        description: error,
        variant: 'destructive',
        duration: 10000,
      });
      setIsRunning(false);
    },
    [pushToast, clearJobId]
  );

  // Subscribe to job status updates via SSE
  const {
    job: activeJob,
    activity: jobActivity,
    algorithms: jobAlgorithms,
    isConnected: isJobConnected,
    isLoading: isJobLoading,
    error: jobError,
    disconnect: disconnectJob,
  } = useJobStatus(projectId, activeJobId, {
    enabled: !!activeJobId,
    onComplete: handleJobComplete,
    onError: handleJobError,
    useMock: IS_MOCK,
  });

  // Sync running state with active job status
  useEffect(() => {
    if (!activeJob) return;

    if (['pending', 'queued', 'running'].includes(activeJob.status)) {
      setIsRunning(true);
    } else {
      setIsRunning(false);
    }
  }, [activeJob]);

  // Keep the run history in step as the job starts, trains and ends.
  const activeJobStatus = activeJob?.status;
  useEffect(() => {
    if (activeJobStatus) refetchRuns();
  }, [activeJobStatus, refetchRuns]);

  // Determine if we're in an initial loading state
  // Show loading if: auth loading, projects loading, OR (no projects data yet AND authenticated)
  const isInitialLoading =
    authLoading ||
    projectsLoading ||
    (isAuthenticated && projects.length === 0 && !project);

  const handleDeleteProject = async () => {
    if (!project) return;

    setIsDeleting(true);
    try {
      await deleteProject(project.id);
      // Navigate back to home after successful deletion
      router.push('/');
    } catch (err) {
      alert(
        `Failed to delete task: ${
          err instanceof Error ? err.message : 'Unknown error'
        }`
      );
      setIsDeleting(false);
    }
  };

  const openRunModal = (prefill: RunPrefill | null) => {
    setRunPrefill(prefill);
    setIsRunModalOpen(true);
  };

  const handleRun = () => openRunModal(newRunPrefill(runsQuery.data));

  // The run on the progress card. It is missing from the history if that could
  // not be loaded, and then the dialog opens as it does for a new run.
  const handleRerunActiveJob = () => {
    const run = runsQuery.data?.runs.find((r) => r.jobId === activeJobId);
    if (run) openRunModal(rerunPrefill(run));
    else handleRun();
  };

  const handleConfirmRun = async (request: RunRequest) => {
    if (!project || !isAuthenticated) return;

    setIsRunning(true);
    try {
      const baseUrl = getApiBaseUrl();
      const response = await authFetch(
        `${baseUrl}/projects/${project.id}/training/start`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            file_id: request.datasetId,
            target_column: request.targetColumn,
            exclude_columns: request.excludeColumns,
            exclude_rows: request.excludeRows,
            early_stop_on_perfect_auc: request.earlyStop,
            enable_parsimonious: request.enableParsimonious,
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.job_id) {
        // Start tracking the job via SSE
        setJobId(data.job_id);
        pushToast({
          title: 'Training Started',
          description: 'Tracking job progress...',
          variant: 'default',
        });
      } else {
        pushToast({
          title: 'Training Error',
          description: data.message || JSON.stringify(data),
          variant: 'destructive',
          duration: 10000,
        });
        setIsRunning(false);
      }
    } catch (err) {
      pushToast({
        title: 'Request Failed',
        description: `Error: ${err instanceof Error ? err.message : 'Unknown error'}`,
        variant: 'destructive',
        duration: 10000,
      });
      setIsRunning(false);
    }
  };

  // Dismiss job progress card
  const handleDismissJob = useCallback(() => {
    clearJobId();
    disconnectJob();
  }, [disconnectJob, clearJobId]);

  // Show loading state while initially loading
  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Header />
        <main className="container-page py-8">
          <LoadingCard />
        </main>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Header />
        <main className="container-page py-8">
          <SignInPrompt />
        </main>
        <Footer />
      </div>
    );
  }

  // Only show "not found" after loading is complete
  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Header />
        <main className="container-page py-8">
          <div className="card text-center py-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Task Not Found
            </h2>
            <p className="text-gray-600 mb-6">
              The task you&apos;re looking for doesn&apos;t exist or has been
              removed.
            </p>
            <Button onClick={() => router.push('/')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="container-page py-8 space-y-6">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-sm text-gray-600"
        >
          <Link href="/projects" className="text-brand-600 hover:underline">
            Projects
          </Link>
          {parentName && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                href={`/projects?project=${encodeURIComponent(parentName)}`}
                className="text-brand-600 hover:underline"
              >
                {parentName}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="text-gray-900">{project.name}</span>
        </nav>

        {/* Project Header */}
        <ProjectHeaderCard
          project={project}
          isRunning={isRunning}
          onRun={handleRun}
          latestResultDate={latestResult?.createdAt}
        />

        {/* Job Progress Card - shown when a job is active */}
        {activeJobId && (
          <JobProgressCard
            job={activeJob}
            isConnected={isJobConnected}
            isLoading={isJobLoading}
            error={jobError}
            activity={jobActivity}
            algorithms={jobAlgorithms}
            onDismiss={handleDismissJob}
            onRerun={handleRerunActiveJob}
          />
        )}

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'overview'
                  ? 'border-brand-500 text-brand-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('activity')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'activity'
                  ? 'border-brand-500 text-brand-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Activity
            </button>
            <button
              onClick={() => setActiveTab('datasets')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'datasets'
                  ? 'border-brand-500 text-brand-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Datasets
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'settings'
                  ? 'border-brand-500 text-brand-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Settings
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' ? (
          <div className="space-y-6">
            <RunHistorySection
              history={runsQuery.data}
              isError={runsQuery.isError}
              isRunning={isRunning}
              onRerun={(run) => openRunModal(rerunPrefill(run))}
            />
            <ProjectResultsTab projectId={project.id} />
          </div>
        ) : activeTab === 'activity' ? (
          <ProjectActivityTab projectId={project.id} />
        ) : activeTab === 'datasets' ? (
          <ProjectDatasetsTab projectId={project.id} />
        ) : (
          <ProjectSettingsTab
            project={project}
            onUpdateProject={updateProject}
            onDeleteProject={handleDeleteProject}
            isDeleting={isDeleting}
          />
        )}
      </main>

      <Footer />

      {/* Run Model Modal */}
      <RunModelModal
        isOpen={isRunModalOpen}
        onClose={() => setIsRunModalOpen(false)}
        projectId={project.id}
        onConfirm={handleConfirmRun}
        prefill={runPrefill}
      />
    </div>
  );
}
