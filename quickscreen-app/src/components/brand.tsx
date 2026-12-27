import { View } from "react-native";
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop, Text as SvgText, TSpan } from "react-native-svg";
import { BRAND_COLORS, LOGO_ARCS, LOGO_CORE, LOGO_SEGMENTS } from "@/lib/logo-paths";
import { OUTFIT } from "@/lib/theme";

/** Rundes QuickDesign-Zeichen (offizielle Pfade). `light` = weißer Kern für dunkle Flächen */
export function LogoMark({ size = 34, light }: { size?: number; light?: boolean }) {
  const core = light ? "#ffffff" : BRAND_COLORS.dark;
  return (
    <Svg width={size} height={size} viewBox="11 590 820 820">
      {LOGO_SEGMENTS.map((s) => (
        <Path key={s.d.slice(0, 24)} d={s.d} fill={BRAND_COLORS[s.color]} />
      ))}
      {LOGO_ARCS.map((d) => (
        <Path key={d.slice(0, 24)} d={d} fill={core} />
      ))}
      <Path d={LOGO_CORE} fill={core} fillRule="evenodd" />
    </Svg>
  );
}

/** „Quick“ + „Screen“ im Logo-Verlauf */
export function Wordmark({ size = 20, light }: { size?: number; light?: boolean }) {
  const w = size * 5.9;
  const h = size * 1.3;
  return (
    <View style={{ width: w, height: h }}>
      <Svg width={w} height={h}>
        <Defs>
          <SvgGradient id="qs" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={BRAND_COLORS.magenta} />
            <Stop offset="1" stopColor={BRAND_COLORS.cyan} />
          </SvgGradient>
        </Defs>
        <SvgText x={0} y={size * 1.02} fontSize={size} fontFamily={OUTFIT} fontWeight="600" letterSpacing={-0.4} fill={light ? "#ffffff" : "#101216"}>
          <TSpan>Quick</TSpan>
          <TSpan fill="url(#qs)">Screen</TSpan>
        </SvgText>
      </Svg>
    </View>
  );
}

/** Zeichen + Wortmarke */
export function Brand({ light, size = 19 }: { light?: boolean; size?: number }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
      <LogoMark size={size * 1.65} light={light} />
      <Wordmark size={size} light={light} />
    </View>
  );
}
