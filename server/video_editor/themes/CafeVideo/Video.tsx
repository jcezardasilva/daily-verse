import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  staticFile,
} from "remotion";
import { Overlay } from "./effects/Overlay";
import { Steam } from "./effects/Steam";
import { Particles } from "./effects/Particles";
import { Hearts } from "./effects/Hearts";
import { TextLayer } from "./effects/TextLayer";

export const Video = ({ text }: { text: string }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  const scale = interpolate(frame, [0, durationInFrames], [1, 1.08], {
    extrapolateRight: "clamp",
  });
  const lightPulse = 0.95 + Math.sin(frame * 0.05) * 0.05;

  const textSpring = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 100 },
  });
  const textTranslateY = interpolate(textSpring, [0, 1], [80, 0]);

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
      <Overlay />
      <Steam frame={frame} durationInFrames={durationInFrames} />
      <Particles frame={frame} />
      <Hearts frame={frame} durationInFrames={durationInFrames} />
      <TextLayer text={text} frame={frame} translateY={textTranslateY} />
    </AbsoluteFill>
  );
};
