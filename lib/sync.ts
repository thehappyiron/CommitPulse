import { DbService } from '@/lib/db';
import { GitHubService } from '@/lib/github';
import { calculateStatus } from '@/lib/status';

export async function performSync() {
  const participants = await DbService.getParticipants();
  const syncTime = new Date().toISOString();
  
  let totalNewCommitsCount = 0;
  const syncedParticipantsDetails: { name: string; newCommits: number }[] = [];

  // Process participants in chunks of 5 to avoid GitHub rate limits and timeouts
  const CHUNK_SIZE = 5;
  for (let i = 0; i < participants.length; i += CHUNK_SIZE) {
    const chunk = participants.slice(i, i + CHUNK_SIZE);
    
    await Promise.allSettled(
      chunk.map(async (p) => {
        try {
          // Fetch latest 10 commits for this participant's repo
          const latestCommits = await GitHubService.fetchLatestCommits(p.owner, p.repo, 10);
          
          if (latestCommits.length === 0) return;

          // Get existing commits for this participant to check duplicates
          const existingCommits = await DbService.getParticipantCommits(p.id);
          const existingShas = new Set(existingCommits.map((c) => c.sha));

          // Filter out commits that are already saved
          const newCommitsToSave = latestCommits.filter((c) => !existingShas.has(c.sha));

          if (newCommitsToSave.length > 0) {
            const commitsWithParticipant = newCommitsToSave.map((c) => ({
              participant_id: p.id,
              sha: c.sha,
              message: c.message,
              author: c.author,
              date: c.date,
              branch: c.branch,
              url: c.url
            }));

            // Save new commits
            const savedCommits = await DbService.saveCommits(commitsWithParticipant);
            totalNewCommitsCount += savedCommits.length;

            const latestCommit = latestCommits[0];
            const newLastPush = latestCommit.date;
            const newLastMessage = latestCommit.message;
            const newAvatarUrl = `https://avatars.githubusercontent.com/${p.owner}`;

            const additionalCommits = savedCommits.length;
            
            const todayStr = new Date().toISOString().split('T')[0];
            const newTodayCommitsCount = savedCommits.filter((c) => 
              c.date.startsWith(todayStr)
            ).length;

            const newStatus = calculateStatus(newLastPush);

            // Update participant record
            await DbService.updateParticipant(p.id, {
              total_commits: p.total_commits + additionalCommits,
              today_commits: p.today_commits + newTodayCommitsCount,
              last_push: newLastPush,
              last_commit_message: newLastMessage,
              avatar_url: newAvatarUrl,
              status: newStatus
            });

            syncedParticipantsDetails.push({
              name: p.name,
              newCommits: savedCommits.length
            });
          } else {
            // Recalculate status anyway (e.g. active transitions to idle if time passes)
            const currentStatus = calculateStatus(p.last_push);
            if (currentStatus !== p.status) {
              await DbService.updateParticipant(p.id, { status: currentStatus });
            }
          }
        } catch (err) {
          console.error(`Sync failed for participant ${p.name} (${p.github_username}):`, err);
        }
      })
    );
  }

  // Save global last sync time
  await DbService.updateLastSyncTime(syncTime);

  return {
    syncTime,
    totalNewCommits: totalNewCommitsCount,
    details: syncedParticipantsDetails
  };
}
