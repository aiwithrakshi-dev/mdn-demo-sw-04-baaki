/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { useRef, useState } from "react";
import { productTour } from "@/lib/product-tour";

type ProductVideoChapter = {
  time: number;
  label: string;
  detail: string;
};

const PRODUCT_VIDEO_CHAPTERS: ProductVideoChapter[] = productTour.chapters;
const PRODUCT_VIDEO_DESCRIPTION =
  "A complete walkthrough of the demo workspace — from reviewing dues to verifying a bank credit.";

function formatChapterTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

export function ProductVideo() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const pendingSeek = useRef<number | null>(null);

  const seekToChapter = (chapter: ProductVideoChapter, index: number) => {
    const video = videoRef.current;
    if (!video) return;

    const section = sectionRef.current;
    if (section) {
      const bounds = section.getBoundingClientRect();
      const isOutsideViewport =
        bounds.bottom < 0 || bounds.top > window.innerHeight;
      if (isOutsideViewport) {
        const prefersReducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        section.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }
    }

    pendingSeek.current = chapter.time;
    if (video.readyState >= 1) {
      video.currentTime = chapter.time;
      pendingSeek.current = null;
    } else {
      video.load();
    }
    setActiveChapter(index);
    void video.play().catch(() => undefined);
  };

  const updateActiveChapter = () => {
    const video = videoRef.current;
    if (!video) return;

    const nextChapter = PRODUCT_VIDEO_CHAPTERS.reduce(
      (currentIndex, chapter, index) =>
        chapter.time <= video.currentTime ? index : currentIndex,
      0
    );
    setActiveChapter(nextChapter);
  };

  return (
    <section
      ref={sectionRef}
      className="public-product-video"
      id="product-video"
      aria-labelledby="product-video-title"
    >
      <div className="public-container public-product-video__inner">
        <div className="public-product-video__header">
          <div className="public-product-video__intro">
            <span className="public-eyebrow">WATCH BAAKI AT WORK</span>
            <h2 id="product-video-title">From outstanding to settled.</h2>
            <p>{PRODUCT_VIDEO_DESCRIPTION}</p>
          </div>
          <p className="public-product-video__accessibility">
            Voice-guided walkthrough · English captions
          </p>
        </div>

        <div className="public-product-video__layout">
          <div className="public-product-video__media">
            <video
              ref={videoRef}
              className="public-product-video__player"
              controls
              playsInline
              preload="none"
              src={productTour.videoSrc}
              poster={productTour.posterSrc}
              aria-label="Baaki product walkthrough: reviewing dues and verifying a bank credit"
              onTimeUpdate={updateActiveChapter}
              onLoadedMetadata={() => {
                if (videoRef.current && pendingSeek.current !== null) {
                  videoRef.current.currentTime = pendingSeek.current;
                  pendingSeek.current = null;
                }
              }}
            >
              <track
                kind="captions"
                label="English captions"
                src={productTour.captionsSrc}
                srcLang="en"
              />
              Your browser does not support the video element. Read the chapter
              summaries beside this player instead.
            </video>
            <div className="public-product-video__media-note">
              <span>{productTour.durationLabel} walkthrough</span>
              <span>Spoken explanation · Captions available</span>
            </div>
          </div>

          <nav
            className="public-product-video__chapters"
            aria-label="Video chapters"
          >
            <div className="public-product-video__chapters-heading">
              <span className="public-product-video__chapters-label">
                IN THIS WALKTHROUGH
              </span>
              <span className="public-product-video__chapters-duration">
                {productTour.durationLabel}
              </span>
            </div>
            <ol>
              {PRODUCT_VIDEO_CHAPTERS.map((chapter, index) => {
                const isActive = activeChapter === index;
                return (
                  <li key={chapter.time}>
                    <button
                      type="button"
                      className={`public-product-video__chapter${
                        isActive ? " is-active" : ""
                      }`}
                      aria-current={isActive ? "step" : undefined}
                      onClick={() => seekToChapter(chapter, index)}
                    >
                      <span className="sr-only">Play </span>
                      <span className="public-product-video__chapter-time">
                        {formatChapterTime(chapter.time)}
                      </span>
                      <span className="public-product-video__chapter-copy">
                        <strong>{chapter.label}</strong>
                        <small>{chapter.detail}</small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>

        <p className="public-product-video__disclaimer">
          Demo workspace only. No live keys, real messages, or money movement.
        </p>
      </div>
    </section>
  );
}
