import { anchorTranslateX } from "../shared/lib/dragPosition.js";
import { resolveFontFamily } from "../shared/lib/fonts.js";
import type { SubtitleLayer } from "../types.js";

type SubtitleLayersProps = {
  readonly subtitles: readonly SubtitleLayer[];
};

export const SubtitleLayers = ({ subtitles }: SubtitleLayersProps) => (
  <>
    {subtitles.map((subtitle, index) => (
      <div
        key={`${index}-${subtitle.text}`}
        style={{
          position: "absolute",
          left: subtitle.left,
          bottom: subtitle.bottom,
          color: subtitle.color,
          fontSize: subtitle.fontSize,
          fontWeight: 510,
          lineHeight: 1.25,
          maxWidth: "70%",
          textAlign: subtitle.align,
          transform: `translateX(${anchorTranslateX(subtitle.align)})`,
          textShadow: "0 3px 18px rgba(0, 0, 0, 0.72)",
          whiteSpace: "pre-wrap",
          fontFamily: resolveFontFamily(subtitle.fontFamily)
        }}
      >
        {subtitle.text}
      </div>
    ))}
  </>
);
