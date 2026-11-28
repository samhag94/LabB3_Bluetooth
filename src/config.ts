/**
 * Central tuning constants. Change values here, not inside classes,
 * so that the test report can refer to one place.
 */
export const Config = {
  /** Algorithm 1: EWMA filter factor (0..1). 1 = no filtering. */
  ewmaAlpha: 0.15,
  /**
   * Algorithm 2: complementary filter factor (0..1) for the accelerometer angle.
   * Small = trust the gyroscope more (smooth, but drifts), large = trust the accelerometer more.
   */
  fusionAlpha: 0.04,
  /** Number of samples averaged at start to find the "arm along body" (0 degree) reference. */
  calibrationSamples: 25,
  /** Internal sensor update interval in milliseconds (20 ms = 50 Hz). */
  internalUpdateIntervalMs: 20,
  /**
   * Sign of the gyroscope rate relative to the accelerometer frame.
   * Flip to -1 if algorithm 2 moves opposite to algorithm 1 during a test.
   */
  internalGyroSign: 1,
  polarGyroSign: 1,
  /** Only devices whose advertised name starts with this are shown in the scan list. */
  polarNamePrefix: 'Polar',
  /** How long a Bluetooth scan runs before it stops by itself. */
  scanDurationMs: 10000,
  /** Preferred Polar sample rate in Hz (Verity Sense supports 52 for ACC and GYRO). */
  polarPreferredSampleRate: 52,
  /** Live graph shows the last N seconds while recording. */
  liveWindowSeconds: 10,
  /** How often the measurement screen re-renders while recording. */
  uiRefreshMs: 100,
  /** CSV column separator. Use ';' if Excel with Swedish settings puts everything in one column. */
  csvSeparator: ',',
} as const;
