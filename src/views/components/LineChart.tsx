import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polyline, Text as SvgText } from 'react-native-svg';
import { AngleSample } from '../../models/types';
import { colors } from '../theme';

interface Props {
  samples: AngleSample[];
  /** If set, only the last N seconds are shown (live mode). */
  windowSeconds?: number;
  height?: number;
}

const PAD = { left: 36, right: 8, top: 8, bottom: 22 };
const MAX_POINTS = 400;

/** Elevation over time for both algorithms. Drawn with react-native-svg, no chart library. */
export function LineChart({ samples, windowSeconds, height = 240 }: Props) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const chart = useMemo(() => {
    if (width === 0) return null;
    const end = samples.length > 0 ? samples[samples.length - 1].t : 0;
    const start = windowSeconds !== undefined ? Math.max(0, end - windowSeconds) : 0;
    const tMax = windowSeconds !== undefined ? Math.max(start + windowSeconds, end) : Math.max(end, 1);
    const visible = samples.filter((s) => s.t >= start);
    const step = Math.max(1, Math.ceil(visible.length / MAX_POINTS));
    const points = visible.filter((_, i) => i % step === 0);

    const maxAngle = Math.max(100, ...points.map((p) => Math.max(p.alg1, p.alg2)));
    const yMax = Math.ceil(maxAngle / 30) * 30;
    const plotW = width - PAD.left - PAD.right;
    const plotH = height - PAD.top - PAD.bottom;
    const x = (t: number) => PAD.left + ((t - start) / (tMax - start || 1)) * plotW;
    const y = (deg: number) => PAD.top + plotH - (Math.max(0, deg) / yMax) * plotH;
    const line = (key: 'alg1' | 'alg2') => points.map((p) => `${x(p.t).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ');

    const yTicks: number[] = [];
    for (let v = 0; v <= yMax; v += 30) yTicks.push(v);
    return { alg1: line('alg1'), alg2: line('alg2'), yTicks, y, start, tMax, plotW };
  }, [samples, windowSeconds, width, height]);

  return (
    <View>
      <View style={[styles.box, { height }]} onLayout={onLayout}>
        {chart ? (
          <Svg width={width} height={height}>
            {chart.yTicks.map((v) => (
              <React.Fragment key={v}>
                <Line x1={PAD.left} x2={width - PAD.right} y1={chart.y(v)} y2={chart.y(v)} stroke={colors.border} strokeWidth={1} />
                <SvgText x={PAD.left - 4} y={chart.y(v) + 4} fontSize={10} fill={colors.muted} textAnchor="end">
                  {`${v}°`}
                </SvgText>
              </React.Fragment>
            ))}
            <SvgText x={PAD.left} y={height - 6} fontSize={10} fill={colors.muted}>{`${chart.start.toFixed(0)} s`}</SvgText>
            <SvgText x={width - PAD.right} y={height - 6} fontSize={10} fill={colors.muted} textAnchor="end">
              {`${chart.tMax.toFixed(0)} s`}
            </SvgText>
            <Polyline points={chart.alg1} fill="none" stroke={colors.alg1} strokeWidth={2} />
            <Polyline points={chart.alg2} fill="none" stroke={colors.alg2} strokeWidth={2} />
          </Svg>
        ) : null}
      </View>
      <View style={styles.legend}>
        <Text style={[styles.legendItem, { color: colors.alg1 }]}>■ Algorithm 1 (acc + EWMA)</Text>
        <Text style={[styles.legendItem, { color: colors.alg2 }]}>■ Algorithm 2 (acc + gyro)</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  legend: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, flexWrap: 'wrap' },
  legendItem: { fontSize: 12, fontWeight: '600' },
});
