export const JOB_MANAGER_PATH = '/tools/job-manager';

export function providerJobsPath(providerId: string): string {
  return `${JOB_MANAGER_PATH}/${encodeURIComponent(providerId)}`;
}

export function jobDetailPath(providerId: string, jobKey: string): string {
  return `${providerJobsPath(providerId)}/${encodeURIComponent(jobKey)}`;
}
