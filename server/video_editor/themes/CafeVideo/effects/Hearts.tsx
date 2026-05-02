import { interpolate } from "remotion";

type HeartsProps = { frame: number; durationInFrames: number };

const HEARTS = [
  { delay: 0,  leftOffset: 0,   size: 120, swaySpeed: 0.07 },
  { delay: 20, leftOffset: 80,  size: 80,  swaySpeed: 0.05 },
  { delay: 40, leftOffset: -50, size: 95,  swaySpeed: 0.09 },
];

const HEART_PATH_LENGTH = 600;

export const Hearts = ({ frame, durationInFrames }: HeartsProps) => (
  <>
    {HEARTS.map(({ delay, leftOffset, size, swaySpeed }, i) => {
      const f = Math.max(frame - delay, 0);

      const riseY = interpolate(f, [0, durationInFrames], [0, -900], {
        extrapolateRight: "clamp",
      });
      const sway = Math.sin(f * swaySpeed) * 18;
      const heartOpacity = interpolate(
        f,
        [0, 15, durationInFrames - 40, durationInFrames - 20],
        [0, 1, 1, 0],
        { extrapolateRight: "clamp" }
      );
      const drawProgress = interpolate(f, [0, 60], [0, 1], {
        extrapolateRight: "clamp",
      });
      const dashOffset = HEART_PATH_LENGTH * (1 - drawProgress);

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
            strokeDasharray={HEART_PATH_LENGTH}
            strokeDashoffset={dashOffset}
          />
        </svg>
      );
    })}
  </>
);
