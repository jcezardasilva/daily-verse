import { Composition } from "remotion";
import { Video } from "./themes/CafeVideo/Video";

const calcDuration = ({ props }: { props: { text: string } }) => {
  const words = props.text.trim().split(/\s+/).length;
  const frames = Math.max(300, 300 + Math.floor(words / 5) * 30); // mínimo 10s, +1s a cada 5 palavras
  return { durationInFrames: frames };
};

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="CafeVideo"
        component={Video}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ text: "Respire. Desacelere." }}
        calculateMetadata={calcDuration}
      />
    </>
  );
};