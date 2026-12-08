import { AudioLines, Film, LayoutTemplate, Mic2, Plus, Scissors, Video } from "lucide-react";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { createProject } from "@/app/auth/actions";

const STUDIO_TEMPLATES = [
  {
    name: "Multi-Cam Video Podcast",
    type: "podcast",
    resolution: "1080p",
    fps: 30,
    aspectRatio: "16:9",
    launch: "podcast",
    icon: Mic2,
    description:
      "Pre-configured for 2–3 camera studio podcast episodes with lower-third speaker plates and 48 kHz dialogue mastering."
  },
  {
    name: "Vertical Reel / Short / TikTok",
    type: "social",
    resolution: "1080p",
    fps: 60,
    aspectRatio: "9:16",
    launch: "shorts",
    icon: Scissors,
    description:
      "Vertical 9:16 60 fps delivery frame with caption safe zones and high-impact hook overlays."
  },
  {
    name: "4K Documentary & Interview",
    type: "documentary",
    resolution: "4k",
    fps: 24,
    aspectRatio: "16:9",
    launch: "editor",
    icon: Film,
    description:
      "Cinematic 24 fps 4K UHD sequence built for Rec.709 grading, B-roll layering and subtitle delivery."
  },
  {
    name: "Broadcast Audio / Sermon Master",
    type: "audio",
    resolution: "1080p",
    fps: 30,
    aspectRatio: "16:9",
    launch: "audio",
    icon: AudioLines,
    description:
      "Audio-first session designed for voice EQ, compression, loudness normalization and WAV export."
  },
  {
    name: "YouTube Long-Form Production",
    type: "video",
    resolution: "1440p",
    fps: 30,
    aspectRatio: "16:9",
    launch: "editor",
    icon: Video,
    description:
      "High-bitrate 1440p widescreen production workspace with logo bug and chapter captioning."
  },
  {
    name: "Square Brand Promo (1:1)",
    type: "social",
    resolution: "1080p",
    fps: 30,
    aspectRatio: "1:1",
    launch: "editor",
    icon: LayoutTemplate,
    description:
      "Square 1:1 social feed cut optimized for LinkedIn, Facebook and branded announcements."
  }
];

export default async function TemplatesPage() {
  const { user, displayName } = await requireStudioUser();

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Production Templates"
      sectionSubtitle="Launch pre-configured broadcast sequences with one click"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {STUDIO_TEMPLATES.map(tpl => {
            const Icon = tpl.icon;
            return (
              <article
                key={tpl.name}
                className="flex flex-col justify-between rounded-[4px] border border-[#222730] bg-[#111317] p-5 hover:border-[#343b49]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-[3px] border border-[#2b313d] bg-[#16191f] text-[#e0a130]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="rounded-[2px] border border-[#262b34] bg-[#15181e] px-2 py-0.5 font-mono text-[10px] text-[#9aa2b1]">
                      {tpl.resolution.toUpperCase()} · {tpl.fps} FPS · {tpl.aspectRatio}
                    </span>
                  </div>
                  <h2 className="mt-4 text-[15px] font-semibold text-[#eceef2]">{tpl.name}</h2>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-[#8d96a5]">
                    {tpl.description}
                  </p>
                </div>

                <form action={createProject} className="mt-5 border-t border-[#1f242e] pt-4">
                  <input type="hidden" name="name" value={`${tpl.name} — ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`} />
                  <input type="hidden" name="description" value={tpl.description} />
                  <input type="hidden" name="project_type" value={tpl.type} />
                  <input type="hidden" name="resolution" value={tpl.resolution} />
                  <input type="hidden" name="fps" value={String(tpl.fps)} />
                  <input type="hidden" name="aspect_ratio" value={tpl.aspectRatio} />
                  <input type="hidden" name="launch" value={tpl.launch} />
                  <button
                    type="submit"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[3px] bg-[#e0a130] text-[12px] font-semibold text-[#0b0c0e] hover:bg-[#f0b94e] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Use Template & Launch
                  </button>
                </form>
              </article>
            );
          })}
        </div>
      </div>
    </StudioShell>
  );
}
