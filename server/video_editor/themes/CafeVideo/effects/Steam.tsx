import { interpolate } from "remotion";

type SteamProps = { frame: number; durationInFrames: number };

export const Steam = ({ frame, durationInFrames }: SteamProps) => (
  <>
    {[...Array(8)].map((_, i) => {
      const seed = i * 100;
      const y = interpolate(frame + seed, [0, durationInFrames], [0, -200]);
      const xOffset = Math.sin((frame + seed) * 0.03) * 10;

      return (
        <div
          key={i}
          style={{
            position: "absolute",
            bottom: 300,
            left: 500 + xOffset,
            width: 20,
            height: 120,
            background: "radial-gradient(circle, rgba(255,255,255,0.15), transparent)",
            borderRadius: 50,
            transform: `translateY(${y}px)`,
            opacity: 0.3,
            filter: "blur(8px)",
          }}
        />
      );
    })}
  </>
);
