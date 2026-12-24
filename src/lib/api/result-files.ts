import { getApiBaseUrl } from '@/lib/api/get-api-base';

/**
 * Where the browser can load a plot, tree or report that a training run made.
 *
 * Results carry the file's address in Spaces, but files there are private and
 * that address does not open. The API sends the same file after checking that
 * the user may see the project, so only the file name is used from the address.
 */
export function resultFileUrl(
  projectId: string,
  storedUrl: string | null | undefined
): string | undefined {
  const name = storedUrl?.split('/').pop();
  if (!name) return undefined;
  return `${getApiBaseUrl()}/projects/${encodeURIComponent(projectId)}/result-files/${encodeURIComponent(name)}`;
}
