import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { Participant, Commit, DashboardStats } from '../types';
import { SEED_PARTICIPANTS } from '../data/seed';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Determine if we should attempt to use Supabase
const hasSupabaseEnv = !!(supabaseUrl && supabaseKey);
const supabase = hasSupabaseEnv ? createClient(supabaseUrl, supabaseKey) : null;

// Local JSON DB settings
const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

interface LocalSchema {
  participants: Participant[];
  commits: Commit[];
  lastSyncTime: string | null;
}

// Ensure the local data directory exists
function ensureDataDirectory() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
}

// Read from the local JSON database
function readLocalDb(): LocalSchema {
  ensureDataDirectory();
  if (!fs.existsSync(DB_FILE)) {
    const data: LocalSchema = {
      participants: [],
      commits: [],
      lastSyncTime: null
    };

    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    return data;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading local JSON database, recreating it:', err);
    // Reset file
    fs.unlinkSync(DB_FILE);
    return readLocalDb();
  }
}

// Write to the local JSON database
function writeLocalDb(data: LocalSchema) {
  ensureDataDirectory();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// DB SERVICE IMPLEMENTATION
export class DbService {
  private static async isSupabaseHealthy(): Promise<boolean> {
    if (!supabase) return false;
    try {
      const { error } = await supabase.from('participants').select('count', { count: 'exact', head: true });
      return !error;
    } catch {
      return false;
    }
  }

  static async getParticipants(): Promise<Participant[]> {
    if (hasSupabaseEnv && await this.isSupabaseHealthy()) {
      try {
        const { data, error } = await supabase!
          .from('participants')
          .select('*')
          .order('name', { ascending: true });
        
        if (error) throw error;
        return data as Participant[];
      } catch (err) {
        console.error('Supabase getParticipants failed, falling back to local JSON:', err);
      }
    }
    
    return readLocalDb().participants;
  }

  static async getCommits(limit = 100): Promise<Commit[]> {
    if (hasSupabaseEnv && await this.isSupabaseHealthy()) {
      try {
        // Query commits joined with participant fields
        const { data, error } = await supabase!
          .from('commits')
          .select(`
            *,
            participants (
              name,
              github_username,
              repo,
              avatar_url
            )
          `)
          .order('date', { ascending: false })
          .limit(limit);

        if (error) throw error;
        
        return data.map((c: any) => ({
          id: c.id,
          participant_id: c.participant_id,
          sha: c.sha,
          message: c.message,
          author: c.author,
          date: c.date,
          branch: c.branch,
          url: c.url,
          created_at: c.created_at,
          participant_name: c.participants?.name,
          github_username: c.participants?.github_username,
          repo_name: c.participants?.repo,
          avatar_url: c.participants?.avatar_url
        }));
      } catch (err) {
        console.error('Supabase getCommits failed, falling back to local JSON:', err);
      }
    }

    const db = readLocalDb();
    // Sort newest first
    const sorted = [...db.commits].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return sorted.slice(0, limit);
  }

  static async getParticipantCommits(participantId: string): Promise<Commit[]> {
    if (hasSupabaseEnv && await this.isSupabaseHealthy()) {
      try {
        const { data, error } = await supabase!
          .from('commits')
          .select('*')
          .eq('participant_id', participantId)
          .order('date', { ascending: false });

        if (error) throw error;
        return data as Commit[];
      } catch (err) {
        console.error('Supabase getParticipantCommits failed, falling back to local JSON:', err);
      }
    }

    const db = readLocalDb();
    return db.commits
      .filter((c) => c.participant_id === participantId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  static async saveCommits(newCommits: Omit<Commit, 'id' | 'created_at'>[]): Promise<Commit[]> {
    if (newCommits.length === 0) return [];

    if (hasSupabaseEnv && await this.isSupabaseHealthy()) {
      try {
        const { data, error } = await supabase!
          .from('commits')
          .insert(newCommits)
          .select();

        if (error) throw error;
        return data as Commit[];
      } catch (err) {
        console.error('Supabase saveCommits failed, falling back to local JSON:', err);
      }
    }

    const db = readLocalDb();
    const saved: Commit[] = [];

    newCommits.forEach((c) => {
      // Check if duplicate SHA
      const exists = db.commits.some((existing) => existing.sha === c.sha);
      if (!exists) {
        const fullCommit: Commit = {
          ...c,
          id: `c-gen-${Math.random().toString(36).substring(2, 9)}`,
          created_at: new Date().toISOString()
        };
        db.commits.push(fullCommit);
        saved.push(fullCommit);
      }
    });

    if (saved.length > 0) {
      writeLocalDb(db);
    }
    return saved;
  }

  static async updateParticipant(
    id: string, 
    updates: Partial<Omit<Participant, 'id' | 'created_at'>>
  ): Promise<Participant | null> {
    if (hasSupabaseEnv && await this.isSupabaseHealthy()) {
      try {
        const { data, error } = await supabase!
          .from('participants')
          .update(updates)
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return data as Participant;
      } catch (err) {
        console.error('Supabase updateParticipant failed, falling back to local JSON:', err);
      }
    }

    const db = readLocalDb();
    const idx = db.participants.findIndex((p) => p.id === id);
    if (idx === -1) return null;

    db.participants[idx] = {
      ...db.participants[idx],
      ...updates
    };

    writeLocalDb(db);
    return db.participants[idx];
  }

  static async getStats(): Promise<DashboardStats> {
    const participants = await this.getParticipants();
    const commits = await this.getCommits(2000); // Fetch a lot for metrics

    const total_participants = participants.length;
    const total_commits = participants.reduce((sum, p) => sum + p.total_commits, 0);
    
    // Calculate today's commits (UTC or local)
    const todayStr = new Date().toISOString().split('T')[0];
    const commits_today = participants.reduce((sum, p) => sum + p.today_commits, 0);

    const active_count = participants.filter((p) => p.status === 'active').length;
    const idle_count = participants.filter((p) => p.status === 'idle').length;
    const inactive_count = participants.filter((p) => p.status === 'inactive').length;

    // Get last sync time
    const last_sync_time = readLocalDb().lastSyncTime;

    return {
      total_participants,
      total_commits,
      commits_today,
      active_count,
      idle_count,
      inactive_count,
      last_sync_time
    };
  }

  static async updateLastSyncTime(isoTime: string) {
    const db = readLocalDb();
    db.lastSyncTime = isoTime;
    writeLocalDb(db);
  }

  static async addParticipant(p: {
    name: string;
    github_username: string;
    repo_url: string;
    owner: string;
    repo: string;
    avatar_url?: string;
  }): Promise<Participant> {
    const newParticipant: Participant = {
      id: `p-add-${Math.random().toString(36).substring(2, 9)}`,
      name: p.name,
      github_username: p.github_username,
      repo_url: p.repo_url,
      owner: p.owner,
      repo: p.repo,
      total_commits: 0,
      today_commits: 0,
      last_push: null,
      status: 'inactive',
      last_commit_message: null,
      avatar_url: p.avatar_url || `https://avatars.githubusercontent.com/${p.owner}`,
      created_at: new Date().toISOString()
    };

    if (hasSupabaseEnv && await this.isSupabaseHealthy()) {
      try {
        const { data, error } = await supabase!
          .from('participants')
          .insert({
            name: p.name,
            github_username: p.github_username,
            repo_url: p.repo_url,
            owner: p.owner,
            repo: p.repo,
            avatar_url: newParticipant.avatar_url,
            total_commits: 0,
            today_commits: 0,
            status: 'inactive'
          })
          .select()
          .single();

        if (error) throw error;
        return data as Participant;
      } catch (err) {
        console.error('Supabase addParticipant failed, falling back to local JSON:', err);
      }
    }

    const db = readLocalDb();
    db.participants.push(newParticipant);
    writeLocalDb(db);
    return newParticipant;
  }

  static async deleteParticipant(id: string): Promise<boolean> {
    if (hasSupabaseEnv && await this.isSupabaseHealthy()) {
      try {
        const { error } = await supabase!
          .from('participants')
          .delete()
          .eq('id', id);

        if (error) throw error;
        return true;
      } catch (err) {
        console.error('Supabase deleteParticipant failed, falling back to local JSON:', err);
      }
    }

    const db = readLocalDb();
    const originalLength = db.participants.length;
    db.participants = db.participants.filter((p) => p.id !== id);
    db.commits = db.commits.filter((c) => c.participant_id !== id);
    
    if (db.participants.length !== originalLength) {
      writeLocalDb(db);
      return true;
    }
    return false;
  }

  static async seedSupabaseIfEmpty(): Promise<boolean> {
    return false;
  }
}
