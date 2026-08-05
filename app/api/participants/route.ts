import { NextResponse } from 'next/server';
import { DbService } from '@/lib/db';
import { GitHubService } from '@/lib/github';
import { calculateStatus } from '@/lib/status';

// Helper to parse GitHub URL and extract owner and repository name
function parseGithubUrl(url: string): { owner: string; repo: string } | null {
  try {
    let cleanUrl = url.trim();
    // Remove trailing slashes and .git
    cleanUrl = cleanUrl.replace(/\.git$/, '').replace(/\/$/, '');
    
    if (cleanUrl.includes('github.com/')) {
      const pathPart = cleanUrl.split('github.com/')[1];
      const parts = pathPart.split('/');
      if (parts.length >= 2) {
        return { owner: parts[0], repo: parts[1] };
      }
    } else if (cleanUrl.startsWith('git@github.com:')) {
      const pathPart = cleanUrl.split('git@github.com:')[1];
      const parts = pathPart.split('/');
      if (parts.length >= 2) {
        return { owner: parts[0], repo: parts[1] };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { repo_url, repo_urls } = body;

    let urls: string[] = [];
    if (Array.isArray(repo_urls)) {
      urls = repo_urls.map(u => u.trim()).filter(Boolean);
    } else if (typeof repo_url === 'string' && repo_url.trim()) {
      urls = [repo_url.trim()];
    }

    if (urls.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Repository URL or URLs are required.' },
        { status: 400 }
      );
    }

    const added: string[] = [];
    const failed: string[] = [];
    const errors: string[] = [];

    // Fetch existing participants to check duplicates
    const existingParticipants = await DbService.getParticipants();
    const existingUsernames = new Set(
      existingParticipants.map(p => p.github_username.toLowerCase())
    );

    // Process repositories in parallel chunks of 3 to prevent timeouts and rate-limiting
    const CHUNK_SIZE = 3;
    for (let i = 0; i < urls.length; i += CHUNK_SIZE) {
      const chunk = urls.slice(i, i + CHUNK_SIZE);
      
      await Promise.all(
        chunk.map(async (url) => {
          try {
            const repoInfo = parseGithubUrl(url);
            if (!repoInfo) {
              failed.push(url);
              errors.push(`Invalid URL format: ${url}`);
              return;
            }

            const { owner, repo } = repoInfo;
            if (existingUsernames.has(owner.toLowerCase())) {
              failed.push(url);
              errors.push(`Monitored user @${owner} already exists.`);
              return;
            }

            // Avoid double additions in the current batch
            existingUsernames.add(owner.toLowerCase());

            // Fetch user profile name and avatar from GitHub API
            let displayName = owner;
            let avatarUrl = `https://avatars.githubusercontent.com/${owner}`;

            try {
              const headers: Record<string, string> = {
                'Accept': 'application/vnd.github.v3+json',
                'User-Agent': 'CommitPulse-Monitor-App',
              };
              if (process.env.GITHUB_PAT) {
                headers['Authorization'] = `token ${process.env.GITHUB_PAT}`;
              }

              const githubUserRes = await fetch(`https://api.github.com/users/${owner}`, {
                headers,
                next: { revalidate: 3600 }
              });

              if (githubUserRes.ok) {
                const githubUserData = await githubUserRes.json();
                if (githubUserData.name) {
                  displayName = githubUserData.name;
                }
                if (githubUserData.avatar_url) {
                  avatarUrl = githubUserData.avatar_url;
                }
              }
            } catch (err) {
              console.error(`Failed to fetch user profile for ${owner}:`, err);
            }

            // 1. Add participant to database
            const newParticipant = await DbService.addParticipant({
              name: displayName,
              github_username: owner,
              repo_url: url,
              owner,
              repo,
              avatar_url: avatarUrl
            });

            // 2. Immediately trigger GitHub sync for this repository to fetch commits
            try {
              const latestCommits = await GitHubService.fetchLatestCommits(owner, repo, 30);

              if (latestCommits.length > 0) {
                const commitsToSave = latestCommits.map((c) => ({
                  participant_id: newParticipant.id,
                  sha: c.sha,
                  message: c.message,
                  author: c.author,
                  date: c.date,
                  branch: c.branch,
                  url: c.url
                }));

                await DbService.saveCommits(commitsToSave);

                const latestCommit = latestCommits[0];
                const lastPush = latestCommit.date;
                const lastMessage = latestCommit.message;
                const avatarUrl = `https://avatars.githubusercontent.com/${owner}`;

                const todayStr = new Date().toISOString().split('T')[0];
                const todayCommitsCount = latestCommits.filter((c) => 
                  c.date.startsWith(todayStr)
                ).length;

                const status = calculateStatus(lastPush);

                // Update the participant with fetched commit stats
                await DbService.updateParticipant(newParticipant.id, {
                  total_commits: latestCommits.length,
                  today_commits: todayCommitsCount,
                  last_push: lastPush,
                  last_commit_message: lastMessage,
                  avatar_url: avatarUrl,
                  status: status
                });
              }
            } catch (syncError) {
              console.error(`Initial GitHub fetch failed for ${owner}/${repo}:`, syncError);
            }

            added.push(url);
          } catch (err: any) {
            console.error(`Error processing repository ${url}:`, err);
            failed.push(url);
            errors.push(`Error adding ${url}: ${err.message || 'unknown error'}`);
          }
        })
      );
    }

    const overallSuccess = added.length > 0;
    return NextResponse.json({
      success: overallSuccess,
      added,
      failed,
      errors,
      message: `${added.length} repositories added successfully. ${failed.length} failed.`
    });
  } catch (error: any) {
    console.error('Add participant API error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to add participants' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Participant ID is required.' },
        { status: 400 }
      );
    }

    const success = await DbService.deleteParticipant(id);
    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Participant not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete participant API error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete participant' },
      { status: 500 }
    );
  }
}
