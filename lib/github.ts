import { Commit } from '../types';

const GITHUB_API_URL = 'https://api.github.com';

export class GitHubService {
  private static getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'CommitPulse-Monitor-App',
    };

    const token = process.env.GITHUB_PAT;
    if (token) {
      headers['Authorization'] = `token ${token}`;
    }

    return headers;
  }

  /**
   * Fetches the latest commits from a GitHub repository
   */
  static async fetchLatestCommits(
    owner: string,
    repo: string,
    limit = 10
  ): Promise<Omit<Commit, 'id' | 'participant_id' | 'created_at'>[]> {
    const url = `${GITHUB_API_URL}/repos/${owner}/${repo}/commits?per_page=${limit}`;
    
    try {
      const response = await fetch(url, {
        headers: this.getHeaders(),
        next: { revalidate: 60 } // Cache results for 60 seconds
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error(`GitHub API error for ${owner}/${repo} (${response.status}):`, errText);
        throw new Error(`GitHub API error ${response.status}: ${response.statusText}`);
      }

      const rawCommits = await response.json();
      
      if (!Array.isArray(rawCommits)) {
        return [];
      }

      return rawCommits.map((c: any) => {
        // Safe extractions
        const sha = c.sha;
        const message = c.commit?.message || 'No commit message';
        const authorName = c.author?.login || c.commit?.author?.name || 'anonymous';
        const commitDate = c.commit?.author?.date || new Date().toISOString();
        const commitUrl = c.html_url || `https://github.com/${owner}/${repo}/commit/${sha}`;
        
        return {
          sha,
          message,
          author: authorName,
          date: commitDate,
          branch: 'main', // Default branch assumed, can be customized if needed
          url: commitUrl
        };
      });
    } catch (err) {
      console.error(`Failed to fetch commits for ${owner}/${repo}:`, err);
      throw err;
    }
  }

  /**
   * Quick status check of GitHub API and Token validation
   */
  static async checkRateLimit(): Promise<{ limit: number; remaining: number; reset: number } | null> {
    const url = `${GITHUB_API_URL}/rate_limit`;
    try {
      const response = await fetch(url, {
        headers: this.getHeaders(),
        cache: 'no-store'
      });

      if (!response.ok) return null;
      const data = await response.json();
      return {
        limit: data.resources?.core?.limit || 0,
        remaining: data.resources?.core?.remaining || 0,
        reset: data.resources?.core?.reset || 0
      };
    } catch {
      return null;
    }
  }
}
