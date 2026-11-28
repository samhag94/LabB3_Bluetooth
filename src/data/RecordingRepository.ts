import * as SQLite from 'expo-sqlite';
import { AngleSample, Recording, RecordingSummary, SensorKind } from '../models/types';

interface RecordingRow {
  id: number;
  started_at: number;
  sensor: SensorKind;
  device_name: string | null;
  duration_s: number;
  sample_count: number;
}

/** Saves recordings in a local SQLite database so they can be opened and exported later. */
export class RecordingRepository {
  private dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

  private db(): Promise<SQLite.SQLiteDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = (async () => {
        const db = await SQLite.openDatabaseAsync('recordings.db');
        await db.execAsync(`
          PRAGMA journal_mode = WAL;
          PRAGMA foreign_keys = ON;
          CREATE TABLE IF NOT EXISTS recordings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            started_at INTEGER NOT NULL,
            sensor TEXT NOT NULL,
            device_name TEXT,
            duration_s REAL NOT NULL,
            sample_count INTEGER NOT NULL
          );
          CREATE TABLE IF NOT EXISTS samples (
            recording_id INTEGER NOT NULL REFERENCES recordings(id) ON DELETE CASCADE,
            t REAL NOT NULL,
            alg1 REAL NOT NULL,
            alg2 REAL NOT NULL
          );
          CREATE INDEX IF NOT EXISTS idx_samples_recording ON samples(recording_id);
        `);
        return db;
      })();
    }
    return this.dbPromise;
  }

  async save(startedAt: number, sensor: SensorKind, deviceName: string | null, samples: AngleSample[]): Promise<number> {
    const db = await this.db();
    const durationS = samples.length > 0 ? samples[samples.length - 1].t : 0;
    let id = 0;
    await db.withTransactionAsync(async () => {
      const result = await db.runAsync(
        'INSERT INTO recordings (started_at, sensor, device_name, duration_s, sample_count) VALUES (?, ?, ?, ?, ?)',
        startedAt,
        sensor,
        deviceName,
        durationS,
        samples.length,
      );
      id = result.lastInsertRowId;
      const statement = await db.prepareAsync('INSERT INTO samples (recording_id, t, alg1, alg2) VALUES (?, ?, ?, ?)');
      try {
        for (const s of samples) await statement.executeAsync(id, s.t, s.alg1, s.alg2);
      } finally {
        await statement.finalizeAsync();
      }
    });
    return id;
  }

  async list(): Promise<RecordingSummary[]> {
    const db = await this.db();
    const rows = await db.getAllAsync<RecordingRow>('SELECT * FROM recordings ORDER BY started_at DESC');
    return rows.map(toSummary);
  }

  async get(id: number): Promise<Recording | null> {
    const db = await this.db();
    const row = await db.getFirstAsync<RecordingRow>('SELECT * FROM recordings WHERE id = ?', id);
    if (!row) return null;
    const samples = await db.getAllAsync<AngleSample>(
      'SELECT t, alg1, alg2 FROM samples WHERE recording_id = ? ORDER BY t',
      id,
    );
    return { ...toSummary(row), samples };
  }

  async remove(id: number): Promise<void> {
    const db = await this.db();
    await db.runAsync('DELETE FROM recordings WHERE id = ?', id);
  }
}

function toSummary(row: RecordingRow): RecordingSummary {
  return {
    id: row.id,
    startedAt: row.started_at,
    sensor: row.sensor,
    deviceName: row.device_name,
    durationS: row.duration_s,
    sampleCount: row.sample_count,
  };
}

export const recordingRepository = new RecordingRepository();
