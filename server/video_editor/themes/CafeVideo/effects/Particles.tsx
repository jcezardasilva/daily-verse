import { random } from "remotion";

type ParticlesProps = { frame: number };

export const Particles = ({ frame }: ParticlesProps) => (
  <>
    {[...Array(20)].map((_, i) => {
      const seed = i * 999;
      const x = random(seed) * 1080;
      const startY = random(seed + 1) * 1920;
      const y = (startY + frame * (0.3 + random(seed + 2))) % 1920;

      return (
        <div
          key={i}
          style={{
            position: "absolute",
            width: 3,
            height: 3,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.4)",
            left: x,
            top: y,
            opacity: 0.6,
          }}
        />
      );
    })}
  </>
);
