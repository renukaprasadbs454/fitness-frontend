import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle, Defs, Line as SvgLine, LinearGradient, Path, Stop, Text as SvgText } from "react-native-svg";
import type { BmiLog } from "@/services/bmi.service";

type Props = {
  history: BmiLog[];
};

const CHART_HEIGHT = 150;
const PADDING_X = 10;
const PADDING_TOP = 20;
const PADDING_BOTTOM = 8;
const PRIMARY = "#2563EB";
const GRID = "#DCE8F8";
const MUTED = "#6B7A90";

export function BmiTrendChart({ history }: Props) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [width, setWidth] = useState(0);

  const points = useMemo(
    () =>
      [...history]
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        .map((log) => ({
          id: log.id,
          date: new Date(log.createdAt),
          bmi: Number(log.bmi),
          category: log.category
        })),
    [history]
  );

  const latestIndex = points.length - 1;
  const active = points[activeIndex ?? latestIndex];
  const previous = points[latestIndex - 1];
  const delta = previous ? active.bmi - previous.bmi : 0;

  const values = points.map((p) => p.bmi);
  const rawMin = values.length ? Math.min(...values) : 0;
  const rawMax = values.length ? Math.max(...values) : 0;
  const pad = Math.max((rawMax - rawMin) * 0.25, 0.5);
  const min = rawMin - pad;
  const max = rawMax + pad;

  const innerWidth = width - PADDING_X * 2;
  const innerHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;
  const xAt = (i: number) => PADDING_X + (points.length === 1 ? innerWidth / 2 : (i / (points.length - 1)) * innerWidth);
  const yAt = (v: number) => PADDING_TOP + innerHeight - ((v - min) / (max - min)) * innerHeight;

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(i)} ${yAt(p.bmi)}`).join(" ");
  const areaPath = points.length
    ? `${linePath} L ${xAt(points.length - 1)} ${PADDING_TOP + innerHeight} L ${xAt(0)} ${PADDING_TOP + innerHeight} Z`
    : "";

  return (
    <View className="rounded-[28px] border border-white/70 bg-white/95 p-5 shadow-soft shadow-slate-900/5">
      <View className="flex-row items-end justify-between">
        <Text className="text-xs font-semibold uppercase tracking-[1.4px] text-muted">BMI Trend</Text>
        {activeIndex === null && previous ? (
          <Text className="text-xs font-semibold text-muted">
            {delta === 0 ? "No change" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)} vs last`}
          </Text>
        ) : null}
      </View>

      {points.length < 2 ? (
        <Text className="mt-3 text-sm leading-6 text-muted">Log at least two entries to see your trend line.</Text>
      ) : (
        <>
          <Text className="mt-1 text-sm font-semibold text-text">
            {active.date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} · {active.bmi.toFixed(1)} · {active.category}
          </Text>

          <View className="mt-3" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
            {width > 0 ? (
              <>
                <Svg width={width} height={CHART_HEIGHT}>
                  <Defs>
                    <LinearGradient id="bmiAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor={PRIMARY} stopOpacity={0.18} />
                      <Stop offset="1" stopColor={PRIMARY} stopOpacity={0} />
                    </LinearGradient>
                  </Defs>

                  <SvgLine x1={PADDING_X} y1={yAt(max)} x2={width - PADDING_X} y2={yAt(max)} stroke={GRID} strokeWidth={1} />
                  <SvgLine x1={PADDING_X} y1={yAt(min)} x2={width - PADDING_X} y2={yAt(min)} stroke={GRID} strokeWidth={1} />
                  <SvgText x={PADDING_X} y={yAt(max) - 6} fontSize={10} fill={MUTED}>
                    {max.toFixed(1)}
                  </SvgText>
                  <SvgText x={PADDING_X} y={yAt(min) + 14} fontSize={10} fill={MUTED}>
                    {min.toFixed(1)}
                  </SvgText>

                  <Path d={areaPath} fill="url(#bmiAreaFill)" />
                  <Path d={linePath} stroke={PRIMARY} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />

                  {points.map((p, i) => {
                    const isActive = i === (activeIndex ?? latestIndex);
                    return (
                      <Circle
                        key={p.id}
                        cx={xAt(i)}
                        cy={yAt(p.bmi)}
                        r={isActive ? 5 : 3}
                        fill={isActive ? PRIMARY : "#FDFEFF"}
                        stroke={PRIMARY}
                        strokeWidth={isActive ? 2 : 1.5}
                      />
                    );
                  })}
                </Svg>

                {points.map((p, i) => (
                  <Pressable
                    key={p.id}
                    onPress={() => setActiveIndex(i === latestIndex ? null : i)}
                    hitSlop={10}
                    style={{ position: "absolute", left: xAt(i) - 14, top: yAt(p.bmi) - 14, width: 28, height: 28 }}
                  />
                ))}
              </>
            ) : null}
          </View>

          <View className="mt-1 flex-row justify-between">
            <Text className="text-xs text-muted">{points[0].date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</Text>
            <Text className="text-xs text-muted">{points[latestIndex].date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</Text>
          </View>
        </>
      )}
    </View>
  );
}
