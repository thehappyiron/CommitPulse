export interface Participant {
  id: string;
  name: string;
  github_username: string;
  repo_url: string;
  owner: string;
  repo: string;
  total_commits: number;
  today_commits: number;
  last_push: string | null;
  status: 'active' | 'idle' | 'inactive';
  last_commit_message: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Commit {
  id: string;
  participant_id: string;
  sha: string;
  message: string;
  author: string;
  date: string;
  branch: string;
  url: string;
  created_at: string;
  // Join fields for frontend ease
  participant_name?: string;
  github_username?: string;
  repo_name?: string;
  avatar_url?: string;
}

export interface DashboardStats {
  total_participants: number;
  total_commits: number;
  commits_today: number;
  active_count: number;
  idle_count: number;
  inactive_count: number;
  last_sync_time: string | null;
}

export type SyncStatus = 'idle' | 'syncing' | 'failed' | 'success';
