import type { SyncConfig } from '../types';
import { createBackupPayload, parseBackupPayload, type PersistedState } from './storage';

export const SYNC_GIST_FILENAME = 'musclelab_cloud_sync_v1.json';
const SYNC_GIST_DESCRIPTION = 'MuscleLab Private Cloud Sync (auto-managed)';

interface GitHubGistFile {
  filename?: string;
  content?: string;
  raw_url?: string;
  truncated?: boolean;
}

interface GitHubGistResponse {
  id: string;
  updated_at: string;
  files: Record<string, GitHubGistFile>;
}

function buildHeaders(token: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

function parseErrorStatus(status: number): string {
  if (status === 401) return 'GitHub Token 无效或已过期，请检查 Token。';
  if (status === 403) return 'GitHub Token 缺少 gist 写入权限或触发速率限制。';
  if (status === 404) return '未找到对应的 Gist，请清空 Gist ID 后重试自动发现。';
  return `GitHub API 请求失败 (HTTP ${status})`;
}

export async function findExistingSyncGist(token: string): Promise<string | null> {
  const res = await fetch('https://api.github.com/gists?per_page=50', {
    method: 'GET',
    headers: buildHeaders(token),
  });
  if (!res.ok) {
    throw new Error(parseErrorStatus(res.status));
  }
  const gists = (await res.json()) as GitHubGistResponse[];
  const found = gists.find((g) => g.files && Boolean(g.files[SYNC_GIST_FILENAME]));
  return found ? found.id : null;
}

export async function pushStateToGist(
  config: SyncConfig,
  state: PersistedState
): Promise<{ gistId: string; syncedAt: string }> {
  const token = config.githubToken.trim();
  if (!token) {
    throw new Error('请先填写 GitHub Personal Access Token（勾选 gist 权限）。');
  }

  let gistId = config.gistId.trim();
  if (!gistId) {
    gistId = (await findExistingSyncGist(token)) ?? '';
  }

  const payload = createBackupPayload({
    ...state,
    updatedAt: state.updatedAt || Date.now(),
  });
  const content = JSON.stringify(payload, null, 2);

  const url = gistId
    ? `https://api.github.com/gists/${encodeURIComponent(gistId)}`
    : 'https://api.github.com/gists';
  const method = gistId ? 'PATCH' : 'POST';

  const body = gistId
    ? {
        description: SYNC_GIST_DESCRIPTION,
        files: { [SYNC_GIST_FILENAME]: { content } },
      }
    : {
        description: SYNC_GIST_DESCRIPTION,
        public: false,
        files: { [SYNC_GIST_FILENAME]: { content } },
      };

  const res = await fetch(url, {
    method,
    headers: buildHeaders(token),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(parseErrorStatus(res.status));
  }

  const data = (await res.json()) as GitHubGistResponse;
  return {
    gistId: data.id,
    syncedAt: new Date().toISOString(),
  };
}

export async function pullStateFromGist(
  config: SyncConfig
): Promise<{ gistId: string; state: PersistedState; syncedAt: string } | null> {
  const token = config.githubToken.trim();
  if (!token) {
    throw new Error('请先填写 GitHub Personal Access Token（勾选 gist 权限）。');
  }

  let gistId = config.gistId.trim();
  if (!gistId) {
    const discovered = await findExistingSyncGist(token);
    if (!discovered) return null;
    gistId = discovered;
  }

  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
    method: 'GET',
    headers: buildHeaders(token),
  });

  if (!res.ok) {
    throw new Error(parseErrorStatus(res.status));
  }

  const data = (await res.json()) as GitHubGistResponse;
  const file = data.files?.[SYNC_GIST_FILENAME];
  if (!file) {
    throw new Error(`该 Gist 中不包含 ${SYNC_GIST_FILENAME} 数据文件。`);
  }

  let rawContent = file.content ?? '';
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url);
    if (!rawRes.ok) throw new Error('拉取完整 Gist 文件内容失败。');
    rawContent = await rawRes.text();
  }

  const state = parseBackupPayload(rawContent);
  return {
    gistId: data.id,
    state,
    syncedAt: new Date().toISOString(),
  };
}

export async function smartSyncWithGist(
  config: SyncConfig,
  localState: PersistedState
): Promise<{
  action: 'pulled' | 'pushed' | 'noop';
  gistId: string;
  syncedAt: string;
  state?: PersistedState;
}> {
  const pulled = await pullStateFromGist(config);

  // No cloud gist exists yet -> push local state to initialize cloud
  if (!pulled) {
    const pushed = await pushStateToGist(config, {
      ...localState,
      updatedAt: localState.updatedAt || Date.now(),
    });
    return {
      action: 'pushed',
      gistId: pushed.gistId,
      syncedAt: pushed.syncedAt,
    };
  }

  const cloudUpdatedAt = pulled.state.updatedAt || 0;
  const localUpdatedAt = localState.updatedAt || 0;

  if (cloudUpdatedAt > localUpdatedAt) {
    return {
      action: 'pulled',
      gistId: pulled.gistId,
      syncedAt: pulled.syncedAt,
      state: pulled.state,
    };
  }

  if (localUpdatedAt > cloudUpdatedAt) {
    const pushed = await pushStateToGist(
      { ...config, gistId: pulled.gistId },
      localState
    );
    return {
      action: 'pushed',
      gistId: pushed.gistId,
      syncedAt: pushed.syncedAt,
    };
  }

  return {
    action: 'noop',
    gistId: pulled.gistId,
    syncedAt: pulled.syncedAt,
  };
}
