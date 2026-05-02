import { interpolate, spring } from "remotion";

type TextLayerProps = { text: string; frame: number };

export const TextLayer = ({ text, frame }: TextLayerProps) => {
  const textSpring = spring({
    frame,
    fps: 30,
    config: { damping: 12, stiffness: 100 },
  });

  const translateY = interpolate(textSpring, [0, 1], [80, 0]);
  const opacity = interpolate(frame, [0, 25], [0, 1]);

  return (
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
  );
};
