import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Defs, Line as SvgLine, LinearGradient, Path, Stop, Text as SvgText } from "react-native-svg";

type Props = {
  title: string;
  points: number[];
  color: string;
  unit?: string;
  xLabels?: string[];
  startLabel?: string;
  endLabel?: string;
};

const CHART_HEIGHT = 150;
const PADDING_X = 10;
const PADDING_TOP = 20;
const PADDING_BOTTOM = 8;
const GRID = "#DCE8F8";
const MUTED = "#6B7A90";

export function ChartCard({ title, points, color, unit = "", xLabels, startLabel, endLabel }: Props) {
  const [width, setWidth] = useState(0);
  const gradientId = useMemo(() => `chartFill-${Math.random().toString(36).slice(2)}`, []);

  const hasData = points.length >= 2;
  const rawMin = hasData ? Math.min(...points) : 0;
  const rawMax = hasData ? Math.max(...points) : 0;
  const pad = Math.max((rawMax - rawMin) * 0.25, rawMax === 0 ? 1 : rawMax * 0.05);
  const min = rawMin - pad;
  const max = rawMax + pad;

  const innerWidth = width - PADDING_X * 2;
  const innerHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;
  const xAt = (i: number) => PADDING_X + (points.length === 1 ? innerWidth / 2 : (i / (points.length - 1)) * innerWidth);
  const yAt = (v: number) => PADDING_TOP + innerHeight - ((v - min) / (max - min)) * innerHeight;

  const linePath = hasData ? points.map((v, i) => `${i === 0 ? "M" : "L"} ${xAt(i)} ${yAt(v)}`).join(" ") : "";
  const areaPath = hasData
    ? `${linePath} L ${xAt(points.length - 1)} ${PADDING_TOP + innerHeight} L ${xAt(0)} ${PADDING_TOP + innerHeight} Z`
    : "";

  const latest = points[points.length - 1];
  const delta = hasData ? latest - points[0] : 0;
  const effectiveStartLabel = xLabels && xLabels.length > 0 ? xLabels[0] : startLabel;
  const effectiveEndLabel = xLabels && xLabels.length > 0 ? xLabels[xLabels.length - 1] : endLabel;

  return (
    <View className="mb-4 rounded-[30px] border border-white/80 bg-white p-5 shadow-soft shadow-slate-900/5">
      <View className="flex-row items-end justify-between">
        <Text className="text-lg font-bold text-text">{title}</Text>
        {hasData ? (
          <Text className="text-xs font-semibold text-muted">
            {delta === 0 ? "No change" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)}${unit}`}
          </Text>
        ) : null}
      </View>

      {!hasData ? (
        <Text className="mt-3 text-sm leading-6 text-muted">Not enough data yet — log a couple more entries to see your trend.</Text>
      ) : (
        <>
          <Text className="mt-1 text-2xl font-bold text-text">
            {latest.toFixed(1)}
            {unit ? ` ${unit}` : ""}
          </Text>

          <View className="mt-3" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
            {width > 0 ? (
              <Svg width={width} height={CHART_HEIGHT}>
                <Defs>
                  <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={color} stopOpacity={0.18} />
                    <Stop offset="1" stopColor={color} stopOpacity={0} />
                  </LinearGradient>
                </Defs>

                <SvgLine x1={PADDING_X} y1={yAt(max)} x2={width - PADDING_X} y2={yAt(max)} stroke={GRID} strokeWidth={1} />
                <SvgLine x1={PADDING_X} y1={yAt(min)} x2={width - PADDING_X} y2={yAt(min)} stroke={GRID} strokeWidth={1} />
                <SvgText x={PADDING_X} y={yAt(max) - 6} fontSize={10} fill={MUTED}>
                  {max.toFixed(1)}
                  {unit}
                </SvgText>
                <SvgText x={PADDING_X} y={yAt(min) + 14} fontSize={10} fill={MUTED}>
                  {min.toFixed(1)}
                  {unit}
                </SvgText>

                <Path d={areaPath} fill={`url(#${gradientId})`} />
                <Path d={linePath} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />

                {points.map((v, i) => {
                  const isLast = i === points.length - 1;
                  return (
                    <Circle
                      key={i}
                      cx={xAt(i)}
                      cy={yAt(v)}
                      r={isLast ? 5 : 3}
                      fill={isLast ? color : "#FDFEFF"}
                      stroke={color}
                      strokeWidth={isLast ? 2 : 1.5}
                    />
                  );
                })}
              </Svg>
            ) : null}
          </View>

          {effectiveStartLabel || effectiveEndLabel ? (
            <View className="mt-1 flex-row justify-between">
              <Text className="text-xs text-muted">{effectiveStartLabel ?? ""}</Text>
              <Text className="text-xs text-muted">{effectiveEndLabel ?? ""}</Text>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
