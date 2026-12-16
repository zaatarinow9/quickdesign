import type { MaterialColor } from "@/lib/files/shared";
import { cn } from "@/lib/utils";

/** Farbpunkt eines Filaments – „transparent“ als Schachbrett */
export function ColorSwatch({ color, className }: { color: MaterialColor; className?: string }) {
  const clear = color.hex === "transparent";
  return (
    <span
      aria-hidden
      className={cn("inline-block shrink-0 rounded-full ring-1 ring-ink/15", className ?? "size-4")}
      style={
        clear
          ? { backgroundImage: "repeating-conic-gradient(#d9d9d9 0 25%, #ffffff 0 50%)", backgroundSize: "8px 8px" }
          : { backgroundColor: color.hex }
      }
    />
  );
}
