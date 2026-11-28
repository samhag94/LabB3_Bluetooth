import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { Config } from '../config';
import { exportCsv } from '../data/CsvExporter';
import { recordingRepository } from '../data/RecordingRepository';
import { MeasurementSession, SessionPhase } from '../models/MeasurementSession';
import { AngleSample } from '../models/types';
import { appState } from '../state/appState';

/**
 * Drives one MeasurementSession for the measurement screen.
 * Samples arrive at ~50 Hz; the screen is refreshed at Config.uiRefreshMs to keep it smooth.
 */
export function useMeasurementViewModel() {
  const sessionRef = useRef<MeasurementSession | null>(null);
  const [phase, setPhase] = useState<SessionPhase>('idle');
  const [samples, setSamples] = useState<AngleSample[]>([]);
  const [savedId, setSavedId] = useState<number | null>(null);

  const begin = useCallback(async () => {
    await sessionRef.current?.stop();
    setSavedId(null);
    setSamples([]);
    const { selectedSensor } = appState.get();
    const session = new MeasurementSession(selectedSensor, {
      onPhase: setPhase,
      onError: (message) => Alert.alert('Sensor problem', message),
    });
    sessionRef.current = session;
    try {
      await session.start();
    } catch (e) {
      Alert.alert('Could not start measurement', (e as Error).message);
    }
  }, []);

  const stop = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) return;
    await session.stop();
  }, []);

  // When the session stops, show all samples and save them to the database.
  useEffect(() => {
    const session = sessionRef.current;
    if (phase !== 'stopped' || !session) return;
    const finalSamples = [...session.samples];
    setSamples(finalSamples);
    if (finalSamples.length === 0) return;
    const deviceName = session.sensor === 'polar' ? (appState.get().connectedDevice?.name ?? null) : null;
    recordingRepository
      .save(session.startedAt, session.sensor, deviceName, finalSamples)
      .then(setSavedId)
      .catch((e: Error) => Alert.alert('Could not save measurement', e.message));
  }, [phase]);

  // Refresh the live graph while recording.
  useEffect(() => {
    if (phase !== 'recording') return;
    const timer = setInterval(() => {
      const session = sessionRef.current;
      if (session) setSamples([...session.samples]);
    }, Config.uiRefreshMs);
    return () => clearInterval(timer);
  }, [phase]);

  // Start on open, stop when leaving the screen.
  useEffect(() => {
    void begin();
    return () => {
      void sessionRef.current?.stop();
    };
  }, [begin]);

  const exportData = useCallback(async () => {
    const session = sessionRef.current;
    if (!session || session.samples.length === 0) return;
    try {
      await exportCsv(session.samples, session.startedAt, session.sensor);
    } catch (e) {
      Alert.alert('Export failed', (e as Error).message);
    }
  }, []);

  const latest = samples.length > 0 ? samples[samples.length - 1] : null;
  return {
    phase,
    sensor: sessionRef.current?.sensor ?? appState.get().selectedSensor,
    samples,
    latest,
    savedId,
    isLive: phase === 'recording',
    stop,
    restart: begin,
    exportData,
  };
}
