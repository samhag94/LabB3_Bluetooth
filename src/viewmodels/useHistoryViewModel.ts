import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { recordingRepository } from '../data/RecordingRepository';
import { RecordingSummary } from '../models/types';

export function useHistoryViewModel() {
  const [recordings, setRecordings] = useState<RecordingSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setRecordings(await recordingRepository.list());
    } catch (e) {
      Alert.alert('Could not load history', (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const remove = useCallback(
    (id: number) => {
      Alert.alert('Delete measurement?', 'This cannot be undone.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await recordingRepository.remove(id);
            await refresh();
          },
        },
      ]);
    },
    [refresh],
  );

  return { recordings, loading, refresh, remove };
}
