type PreviewMediaProps = {
  readonly src: string | null;
  readonly kind: "image" | "video" | "solid";
};

export const PreviewMedia = ({ src, kind }: PreviewMediaProps) => {
  if (src === null || kind === "solid") {
    return <div className="absolute inset-0 bg-[linear-gradient(135deg,#141516,#23252a)]" />;
  }

  if (kind === "video") {
    return <video src={src} className="absolute inset-0 h-full w-full object-cover" muted loop autoPlay playsInline />;
  }

  return <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />;
};
