/**
 * Projects API service
 * Handles fetching and managing projects from the backend API
 */

import { Project, DashboardStats } from '@/types/project';
import {
  mockProjects,
  mockTaskHistory,
  mockDashboardStats,
} from '@/lib/mock-data';
import { logger } from '@/lib/logger';
import { getRelativeTime } from '@/lib/utils/date-utils';
import { getApiUrl } from '@/lib/api/utils';
import { authFetch } from '@/lib/auth-fetch';
import { PARENT_KEY, withParent } from '@/lib/project-tree';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RawProject = any;

/**
 * Helper to safely parse dates, fallback to current date if invalid
 */
function parseDate(dateValue: string | Date | null | undefined): Date {
  if (!dateValue) return new Date();
  const parsed = new Date(dateValue);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

/**
 * Fetch projects list from the backend API or mock data
 * @returns Promise resolving to array of projects
 */
export async function fetchProjects(): Promise<Project[]> {
  // Check if mock mode is enabled
  const dataMode = process.env.NEXT_PUBLIC_DATA_MODE;

  if (dataMode === 'mock') {
    logger.debug('Using mock data (NEXT_PUBLIC_DATA_MODE=mock)');
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    return [...mockProjects, ...mockTaskHistory];
  }

  const apiUrl = getApiUrl();

  logger.debug({ url: `${apiUrl}/projects` }, 'Fetching projects from API');

  const response = await fetch(`${apiUrl}/projects`, {
    method: 'GET',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(
      `Failed to fetch projects: ${response.status} ${response.statusText} - ${errorText}`
    );
  }

  const data = await response.json();

  // Debug: Log full API response
  logger.debug(
    {
      responseType: typeof data,
      isArray: Array.isArray(data),
      hasProjectsProperty: 'projects' in (data || {}),
    },
    'Projects API response received'
  );

  // Handle both array response and object with projects property
  const projectsArray: RawProject[] = Array.isArray(data)
    ? data
    : data?.projects || [];
  logger.debug({ count: projectsArray.length }, 'Projects array extracted');

  // Normalize projects to ensure valid status values and convert date strings to Date objects
  const projects = projectsArray.map((project: RawProject) => {
    // Debug: Log raw project data to see API format
    logger.debug(
      {
        id: project.id,
        file_count: project.file_count,
        created_at: project.created_at,
        updated_at: project.updated_at,
        last_activity: project.last_activity,
      },
      'Raw project data from API'
    );

    // Use last_activity.created_at for relative time calculation
    const lastActivityDate = project.last_activity?.created_at
      ? parseDate(project.last_activity.created_at)
      : parseDate(project.updated_at);
    const lastActivity = getRelativeTime(lastActivityDate);

    return {
      id: project.id,
      name: project.name,
      description: project.description,
      createdAt: parseDate(project.created_at),
      updatedAt: parseDate(project.updated_at),
      completedAt: undefined, // API doesn't provide this yet
      datasetCount: project.file_count ?? 0,
      lastActivity,
      lastActivityAt: lastActivityDate,
      metadata: project.project_metadata ?? {},
      datasets: [], // Datasets are fetched separately per project
    };
  });

  logger.info({ count: projects.length }, 'Returning normalized projects');
  return projects;
}

/**
 * Delete a project via the backend API
 * @param projectId - ID of the project to delete
 * @returns Promise resolving when deletion is complete
 */
export async function deleteProject(projectId: string): Promise<void> {
  // Check if mock mode is enabled
  const dataMode = process.env.NEXT_PUBLIC_DATA_MODE;

  if (dataMode === 'mock') {
    logger.debug({ projectId }, 'Mock deletion (NEXT_PUBLIC_DATA_MODE=mock)');
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    return;
  }

  const apiUrl = getApiUrl();

  logger.info(
    { projectId, url: `${apiUrl}/projects/${projectId}` },
    'Deleting project via API'
  );

  const response = await fetch(`${apiUrl}/projects/${projectId}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(
      `Failed to delete project: ${response.status} ${response.statusText} - ${errorText}`
    );
  }

  logger.info({ projectId }, 'Successfully deleted project');
}

/**
 * Create a new project via the backend API or mock
 * @param data - Project creation data
 * @returns Promise resolving to created project
 */
export async function createProject(data: {
  name: string;
  description: string;
  parent?: string;
}): Promise<Project> {
  const { parent, ...fields } = data;
  const metadata = parent ? { [PARENT_KEY]: parent } : {};

  // Check if mock mode is enabled
  const dataMode = process.env.NEXT_PUBLIC_DATA_MODE;

  if (dataMode === 'mock') {
    logger.debug(
      { name: data.name },
      'Using mock data (NEXT_PUBLIC_DATA_MODE=mock)'
    );
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    // Return mock project
    const newProject: Project = {
      id: `mock-${Date.now()}`,
      name: data.name,
      description: data.description,
      createdAt: new Date(),
      updatedAt: new Date(),
      datasets: [],
      datasetCount: 0,
      lastActivity: 'just now',
      metadata,
    };
    return newProject;
  }

  const apiUrl = getApiUrl();

  logger.info(
    { name: data.name, url: `${apiUrl}/projects` },
    'Creating project via API'
  );

  const response = await fetch(`${apiUrl}/projects`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(
      parent ? { ...fields, project_metadata: metadata } : fields
    ),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(
      `Failed to create project: ${response.status} ${response.statusText} - ${errorText}`
    );
  }

  const project = await response.json();

  // Debug: Log full API response for created project
  logger.debug(
    { projectId: project.id, name: project.name },
    'Project created via API'
  );

  // Use last_activity.created_at for relative time calculation
  const lastActivityDate = project.last_activity?.created_at
    ? parseDate(project.last_activity.created_at)
    : parseDate(project.updated_at);
  const lastActivity = getRelativeTime(lastActivityDate);

  return {
    id: project.id,
    name: project.name,
    description: project.description,
    createdAt: parseDate(project.created_at),
    updatedAt: parseDate(project.updated_at),
    completedAt: undefined,
    datasetCount: project.file_count ?? 0,
    lastActivity,
    lastActivityAt: lastActivityDate,
    metadata: project.project_metadata ?? {},
    datasets: [],
  };
}

/**
 * File a task under a parent project, or take it out when `parent` is null.
 * @returns The task's new metadata
 */
export async function setTaskParent(
  task: Project,
  parent: string | null
): Promise<Record<string, unknown>> {
  const metadata = withParent(task, parent);

  if (process.env.NEXT_PUBLIC_DATA_MODE === 'mock') return metadata;

  // Send only the metadata. The API reads that as filing, not as work on the
  // task, and leaves its last-updated time alone. It also replaces the whole
  // object, which is why the task's other keys go back with it.
  const response = await authFetch(`${getApiUrl()}/projects/${task.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ project_metadata: metadata }),
  });

  if (!response.ok) {
    throw new Error(
      `Failed to move task: ${response.status} ${response.statusText}`
    );
  }
  return metadata;
}

/**
 * Fetch dashboard statistics from the backend API or mock data
 * @returns Promise resolving to dashboard statistics
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  // Check if mock mode is enabled
  const dataMode = process.env.NEXT_PUBLIC_DATA_MODE;

  if (dataMode === 'mock') {
    logger.debug('Using mock data for stats (NEXT_PUBLIC_DATA_MODE=mock)');
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    return mockDashboardStats;
  }

  const apiUrl = getApiUrl();

  logger.debug(
    { url: `${apiUrl}/dashboard/stats` },
    'Fetching dashboard stats from API'
  );

  const response = await fetch(`${apiUrl}/dashboard/stats`, {
    method: 'GET',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(
      `Failed to fetch dashboard stats: ${response.status} ${response.statusText} - ${errorText}`
    );
  }

  const data = await response.json();
  return data;
}
