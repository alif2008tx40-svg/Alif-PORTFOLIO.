import type {
  PortfolioConfig,
  ProjectRecord,
  SpecificCategoryId,
} from '../data/portfolioData';

export interface AuthStatus {
  configured: boolean;
  authenticated: boolean;
  envOverride: boolean;
  email: string;
}

export interface PortfolioPayload {
  config: PortfolioConfig;
  projects: ProjectRecord[];
}

export interface ProjectInput {
  title: string;
  category: SpecificCategoryId;
  description: string;
  year: string;
  image: string;
  imageAlt?: string;
  externalUrl?: string;
  featured: boolean;
  status?: 'published' | 'draft';
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(
      data?.error || `Request failed (${res.status})`,
      res.status
    );
  }
  return data as T;
}

export function fetchPublicPortfolio(): Promise<PortfolioPayload> {
  return requestJson<PortfolioPayload>('/api/portfolio');
}

export function fetchAuthStatus(token?: string | null): Promise<AuthStatus> {
  return requestJson<AuthStatus>('/api/auth/status', {}, token);
}

export function setupAdminAccount(
  email: string,
  password: string
): Promise<{ token: string; email: string }> {
  return requestJson('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function loginAdmin(
  email: string,
  password: string
): Promise<{ token: string; email: string }> {
  return requestJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function logoutAdmin(token: string): Promise<{ ok: boolean }> {
  return requestJson('/api/auth/logout', { method: 'POST' }, token);
}

export function changeAdminPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean }> {
  return requestJson(
    '/api/auth/change-password',
    {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    },
    token
  );
}

export function fetchAdminPortfolio(token: string): Promise<PortfolioPayload> {
  return requestJson<PortfolioPayload>('/api/admin/portfolio', {}, token);
}

export function uploadAdminImage(
  token: string,
  payload: { filename: string; mimeType: string; dataUrl: string }
): Promise<{ url: string; filename: string; size: number }> {
  return requestJson(
    '/api/admin/upload',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function createProject(
  token: string,
  project: ProjectInput
): Promise<{ project: ProjectRecord }> {
  return requestJson(
    '/api/admin/projects',
    {
      method: 'POST',
      body: JSON.stringify(project),
    },
    token
  );
}

export function createProjectsBatch(
  token: string,
  projects: ProjectInput[]
): Promise<{ projects: ProjectRecord[] }> {
  return requestJson(
    '/api/admin/projects/batch',
    {
      method: 'POST',
      body: JSON.stringify({ projects }),
    },
    token
  );
}

export function updateProject(
  token: string,
  id: string,
  updates: Partial<ProjectInput>
): Promise<{ project: ProjectRecord }> {
  return requestJson(
    `/api/admin/projects/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(updates),
    },
    token
  );
}

export function deleteProject(
  token: string,
  id: string
): Promise<{ ok: boolean }> {
  return requestJson(
    `/api/admin/projects/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token
  );
}

export function toggleProjectFeatured(
  token: string,
  id: string
): Promise<{ project: ProjectRecord }> {
  return requestJson(
    `/api/admin/projects/${encodeURIComponent(id)}/featured`,
    { method: 'PATCH' },
    token
  );
}

export function toggleProjectStatus(
  token: string,
  id: string
): Promise<{ project: ProjectRecord }> {
  return requestJson(
    `/api/admin/projects/${encodeURIComponent(id)}/status`,
    { method: 'PATCH' },
    token
  );
}

export function updatePortfolioConfig(
  token: string,
  config: PortfolioConfig
): Promise<{ config: PortfolioConfig }> {
  return requestJson(
    '/api/admin/config',
    {
      method: 'PUT',
      body: JSON.stringify(config),
    },
    token
  );
}

export function resetAdminProjects(
  token: string
): Promise<PortfolioPayload> {
  return requestJson(
    '/api/admin/reset',
    { method: 'POST' },
    token
  );
}
