import Svg, { Circle, Ellipse, Line, Path, Rect, Text as SvgText } from "react-native-svg";

type Props = {
  angle: "front" | "back" | "left" | "right";
};

export function PoseGuide({ angle }: Props) {
  const sidePose = angle === "left" || angle === "right";
  const label = angle === "front" ? "FRONT" : angle === "back" ? "BACK" : angle === "left" ? "LEFT" : "RIGHT";
  const arrowPath =
    angle === "front"
      ? "M18 24 H102"
      : angle === "back"
        ? "M102 24 H18"
        : angle === "left"
          ? "M90 24 H30"
          : "M30 24 H90";
  const arrowHead =
    angle === "front"
      ? "M102 24 L92 18 M102 24 L92 30"
      : angle === "back"
        ? "M18 24 L28 18 M18 24 L28 30"
        : angle === "left"
          ? "M30 24 L40 18 M30 24 L40 30"
          : "M90 24 L80 18 M90 24 L80 30";

  return (
    <Svg width="100%" height="100%" viewBox="0 0 120 160" opacity={0.24}>
      <Rect x="18" y="12" width="84" height="24" rx="12" fill="#E2E8F0" />
      <Path d={arrowPath} stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
      <Path d={arrowHead} stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
      <SvgText x="60" y="28" fontSize="9" fontWeight="700" fill="#475569" textAnchor="middle">
        {label}
      </SvgText>
      <Circle cx="60" cy="54" r="13" fill="#CBD5E1" />
      {sidePose ? (
        <>
          <Ellipse cx="60" cy="86" rx="15" ry="28" fill="#CBD5E1" />
          <Line x1="58" y1="68" x2="76" y2="78" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
          <Line x1="56" y1="74" x2="48" y2="95" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
          <Line x1="58" y1="112" x2="72" y2="144" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
          <Line x1="56" y1="112" x2="52" y2="144" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <Rect x="43" y="62" width="34" height="46" rx="15" fill="#CBD5E1" />
          <Line x1="43" y1="76" x2="28" y2="98" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
          <Line x1="77" y1="76" x2="92" y2="98" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
          <Line x1="52" y1="108" x2="42" y2="144" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
          <Line x1="68" y1="108" x2="78" y2="144" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
        </>
      )}
    </Svg>
  );
}

