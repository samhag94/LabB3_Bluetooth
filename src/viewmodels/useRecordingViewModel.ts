import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { exportCsv } from '../data/CsvExporter';
import { recordingRepository } from '../data/RecordingRepository';
import { Recording } from '../models/types';

export function useRecordingViewModel(id: number) {
  const [recording, setRecording] = useState<Recording | null>(null);

  useEffect(() => {
    recordingRepository
      .get(id)
      .then(setRecording)
      .catch((e: Error) => Alert.alert('Could not open measurement', e.message));
  }, [id]);

  const exportData = useCallback(async () => {
    if (!recording) return;
    try {
      await exportCsv(recording.samples, recording.startedAt, recording.sensor);
    } catch (e) {
      Alert.alert('Export failed', (e as Error).message);
    }
  }, [recording]);

  return { recording, exportData };
}
