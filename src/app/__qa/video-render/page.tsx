import { notFound } from "next/navigation";
import { VideoRenderFixture } from "./video-render-fixture";

export default function VideoRenderQaPage() {
  if (process.env.DRIX_QA_MODE !== "1") notFound();
  return <VideoRenderFixture />;
}
