import { PlayIcon } from "@hugeicons/core-free-icons";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { m } from "~/paraglide/messages";
import { Icon } from "~/shared/ui/components/icon";
import { ScrollReveal } from "~/shared/ui/components/scroll-reveal";
import { Section } from "~/shared/ui/components/section";
import { VIDEO_DEFAULT_PLAYBACK_RATE, VIDEO_EMBED_URL, VIDEO_POSTER_IMAGE } from "./constants";

export function VideoOverviewSection() {
  return (
    <Section id="video-overview" background="muted" container={false} className="py-16!">
      <div className="mx-auto max-w-7xl px-4 sm:px-12 lg:px-16">
        <ScrollReveal>
          <p className="mx-auto mb-8 text-center headline-font-accent text-lg text-text-secondary! sm:mb-10 sm:text-xl">
            {m.video_title()}
          </p>
        </ScrollReveal>

        <EmbeddedVideo />
      </div>
    </Section>
  );
}

function EmbeddedVideo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });
  const rawY = useTransform(scrollYProgress, [0, 1], [30, -30]);
  const y = useSpring(rawY, { stiffness: 72, damping: 22, mass: 0.8 });

  const setPlaybackRate = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({
        event: "command",
        func: "setPlaybackRate",
        args: [VIDEO_DEFAULT_PLAYBACK_RATE]
      }),
      new URL(VIDEO_EMBED_URL).origin
    );
  }, []);

  useEffect(() => {
    if (!isPlaying) return;

    const timeoutIds = [300, 900, 1600].map((delay) => window.setTimeout(setPlaybackRate, delay));

    return () => timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId));
  }, [isPlaying, setPlaybackRate]);

  return (
    <div ref={containerRef} className="relative mx-auto max-w-5xl">
      <motion.div style={{ y }}>
        <div className="relative">
          {isPlaying ? (
            <iframe
              ref={iframeRef}
              src={VIDEO_EMBED_URL}
              title={m.video_title()}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              onLoad={setPlaybackRate}
              className="h-full w-full aspect-16/10 bg-background overflow-hidden rounded-[14px] border border-input shadow-sm corner-superellipse/1.5 sm:rounded-[26px]"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsPlaying(true)}
              aria-label={m.video_play_aria()}
              className="group relative h-full w-full cursor-pointer overflow-hidden rounded-[14px] border border-input shadow-sm corner-superellipse/1.5 sm:rounded-[26px]"
            >
              <img
                src={VIDEO_POSTER_IMAGE}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-center"
              />
              <span className="absolute inset-0 flex cursor-pointer items-center justify-center transition-colors duration-200 hover:bg-black/2">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary text-white shadow-sm transition-transform duration-200 group-hover:scale-105 group-active:scale-[0.98] sm:size-16">
                  <Icon icon={PlayIcon} size={30} className="translate-x-0.5" />
                </span>
              </span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
