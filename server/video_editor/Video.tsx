import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  random,
  staticFile,
} from "remotion";

export const Video = ({ text }: { text: string }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // 🎥 Zoom suave (mais natural com easing)
  const scale = interpolate(frame, [0, durationInFrames], [1, 1.08], {
    extrapolateRight: "clamp",
  });

  // 💡 leve pulsação de luz
  const lightPulse =
    0.95 + Math.sin(frame * 0.05) * 0.05;

  // ✍️ animação do texto (spring = mais orgânico)
  const textSpring = spring({
    frame,
    fps: 30,
    config: {
      damping: 12,
      stiffness: 100,
    },
  });

  const translateY = interpolate(textSpring, [0, 1], [80, 0]);
  const opacity = interpolate(frame, [0, 25], [0, 1]);

  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url(${staticFile("cafe.jpg")})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        transform: `scale(${scale})`,
        filter: `brightness(${lightPulse})`,
      }}
    >
      {/* 🎞️ overlay cinematográfico */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(to top, rgba(0,0,0,0.6), rgba(0,0,0,0.1))",
        }}
      />

      {/* ☕ VAPOR DO CAFÉ */}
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
              background:
                "radial-gradient(circle, rgba(255,255,255,0.15), transparent)",
              borderRadius: 50,
              transform: `translateY(${y}px)`,
              opacity: 0.3,
              filter: "blur(8px)",
            }}
          />
        );
      })}

      {/* ✨ PARTÍCULAS FLUTUANDO */}
      {[...Array(20)].map((_, i) => {
        const seed = i * 999;

        const x = random(seed) * 1080;
        const startY = random(seed + 1) * 1920;

        const y =
          (startY + frame * (0.3 + random(seed + 2))) % 1920;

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

      {/* ❤️ CORAÇÕES SUBINDO DA XÍCARA */}
      {[
        { delay: 0,  leftOffset: 0,   size: 120, swaySpeed: 0.07 },
        { delay: 20, leftOffset: 80,  size: 80,  swaySpeed: 0.05 },
        { delay: 40, leftOffset: -50, size: 95,  swaySpeed: 0.09 },
      ].map(({ delay, leftOffset, size, swaySpeed }, i) => {
        const heartLength = 600;
        const f = Math.max(frame - delay, 0);

        const riseY = interpolate(f, [0, durationInFrames], [0, -900], {
          extrapolateRight: "clamp",
        });

        const sway = Math.sin(f * swaySpeed) * 18;

        const heartOpacity = interpolate(f, [0, 15, durationInFrames - 40, durationInFrames - 20], [0, 1, 1, 0], {
          extrapolateRight: "clamp",
        });

        const drawProgress = interpolate(f, [0, 60], [0, 1], {
          extrapolateRight: "clamp",
        });
        const dashOffset = heartLength * (1 - drawProgress);

        return (
          <svg
            key={i}
            style={{
              position: "absolute",
              left: 280 + leftOffset,
              bottom: 320,
              opacity: heartOpacity,
              transform: `translateY(${riseY}px) translateX(${sway}px)`,
            }}
            width={size}
            height={size * 0.92}
            viewBox="0 0 100 90"
          >
            <path
              d="M50 80 C10 55, 0 30, 10 18 C18 8, 32 6, 42 14 C45 16, 48 20, 50 24 C52 20, 55 16, 58 14 C68 6, 82 8, 90 18 C100 30, 90 55, 50 80 Z"
              fill="none"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={heartLength}
              strokeDashoffset={dashOffset}
            />
          </svg>
        );
      })}

      {/* ✍️ TEXTO */}
      <div
        style={{
          position: "absolute",
          bottom: 600,
          left: 60,
          right: 60,
          opacity,
          transform: `translateY(${translateY}px)`,
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(245, 239, 226, 0.92)",
            borderRadius: "12px 40px 36px 20px / 30px 20px 40px 16px",
            padding: "40px 50px",
          }}
        >
          <div
            style={{
              color: "#3a2010",
              fontSize: 60,
              fontWeight: "bold",
              lineHeight: 1.3,
            }}
          >
            {text}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};