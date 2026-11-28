import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Config } from '../config';
import { AngleSample, SensorKind } from '../models/types';

/** Builds CSV text. Kept separate from file handling so it is easy to test. */
export function toCsv(samples: AngleSample[], separator: string = Config.csvSeparator): string {
  const header = ['time_s', 'elevation_alg1_deg', 'elevation_alg2_deg'].join(separator);
  const lines = samples.map((s) => [s.t.toFixed(3), s.alg1.toFixed(2), s.alg2.toFixed(2)].join(separator));
  return [header, ...lines].join('\n') + '\n';
}

export function csvFileName(startedAt: number, sensor: SensorKind): string {
  const d = new Date(startedAt);
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `elevation_${sensor}_${stamp}.csv`;
}

/** Writes the CSV to the cache folder and opens the share sheet (save to Drive, e-mail, etc.). */
export async function exportCsv(samples: AngleSample[], startedAt: number, sensor: SensorKind): Promise<void> {
  const file = new File(Paths.cache, csvFileName(startedAt, sensor));
  if (file.exists) file.delete();
  file.create();
  await file.write(toCsv(samples));
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error(`Sharing is not available. The file was saved to ${file.uri}`);
  }
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: 'Export measurement', UTI: 'public.comma-separated-values-text' });
}
