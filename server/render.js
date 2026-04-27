import path from "path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

async function renderVideo(text, output) {
  const entry = path.resolve("./video_editor/index.tsx");

  // cria bundle
  const bundleLocation = await bundle({
    entryPoint: entry,
    publicDir: path.resolve("./public"),
  });

  // seleciona composição
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: "CafeVideo",
    inputProps: { text },
  });

  // renderiza vídeo
  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: "h264",
    outputLocation: output,
    inputProps: { text },
    concurrency: 1,
    timeoutInMilliseconds: 120000,
    chromiumOptions: {
      args: ["--no-sandbox"],
    },
  });
}

// execução
(async () => {
  await renderVideo(
    "Sua pausa também é importante.",
    "video.mp4"
  );

  console.log("✅ Vídeo gerado!");
})();