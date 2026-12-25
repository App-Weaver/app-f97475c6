import { getSql } from "@/lib/db";

let schemaPromise: Promise<boolean> | null = null;

export async function ensureDatabaseSchema(): Promise<boolean> {
  const sql = getSql();
  if (!sql) return false;
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS smg_player_profiles (
          user_id TEXT PRIMARY KEY,
          display_name TEXT NOT NULL,
          career_xp INTEGER NOT NULL DEFAULT 0,
          games_played INTEGER NOT NULL DEFAULT 0,
          games_won INTEGER NOT NULL DEFAULT 0,
          best_net_worth NUMERIC NOT NULL DEFAULT 0,
          unlocked_badges JSONB NOT NULL DEFAULT '[]'::jsonb,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS smg_leaderboard_entries (
          id BIGSERIAL PRIMARY KEY,
          player_key TEXT NOT NULL,
          user_id TEXT,
          display_name TEXT NOT NULL,
          mode TEXT NOT NULL,
          date_key TEXT NOT NULL,
          net_worth NUMERIC NOT NULL,
          profit_pct NUMERIC NOT NULL DEFAULT 0,
          players_count INTEGER NOT NULL DEFAULT 4,
          rounds INTEGER NOT NULL DEFAULT 12,
          won BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS smg_leaderboard_unique_idx
        ON smg_leaderboard_entries (player_key, mode, date_key)
      `;

      await sql`
        CREATE INDEX IF NOT EXISTS smg_leaderboard_rank_idx
        ON smg_leaderboard_entries (mode, date_key, net_worth DESC)
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS smg_game_rooms (
          code TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          host_key TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'lobby',
          is_public BOOLEAN NOT NULL DEFAULT TRUE,
          max_players INTEGER NOT NULL DEFAULT 12,
          state JSONB NOT NULL,
          version INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE INDEX IF NOT EXISTS smg_rooms_public_idx
        ON smg_game_rooms (is_public, status, updated_at DESC)
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS smg_hub_progress (
          id BIGSERIAL PRIMARY KEY,
          user_id TEXT NOT NULL,
          date_key TEXT NOT NULL,
          status TEXT NOT NULL,
          score NUMERIC NOT NULL DEFAULT 0,
          summary_note TEXT,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS smg_hub_progress_unique_idx
        ON smg_hub_progress (user_id, date_key)
      `;

      // Idempotent upgrades so existing tables have no upper bound on net_worth / profit_pct / score
      await sql`ALTER TABLE smg_leaderboard_entries ALTER COLUMN net_worth TYPE NUMERIC`;
      await sql`ALTER TABLE smg_leaderboard_entries ALTER COLUMN profit_pct TYPE NUMERIC`;
      await sql`ALTER TABLE smg_player_profiles ALTER COLUMN best_net_worth TYPE NUMERIC`;
      await sql`ALTER TABLE smg_hub_progress ALTER COLUMN score TYPE NUMERIC`;

      return true;
    } catch (err) {
      schemaPromise = null;
      console.error("Failed to ensure SMG database schema:", err);
      return false;
    }
  })();

  return schemaPromise;
}
