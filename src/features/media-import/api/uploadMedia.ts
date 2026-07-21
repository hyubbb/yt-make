export type UploadTarget = "music" | "background";

/**
 * 로컬 dev 서버에 파일 바이트를 올려 public 폴더에 저장합니다.
 * 브라우저가 파일의 절대 경로를 알려주지 않기 때문에, 렌더러가 같은 파일을 찾으려면 이 방법뿐입니다.
 */
export const uploadMedia = async (target: UploadTarget, file: File): Promise<void> => {
  const response = await fetch(`/api/upload?target=${target}&name=${encodeURIComponent(file.name)}`, {
    method: "POST",
    body: file
  });

  if (!response.ok) {
    const result: unknown = await response.json().catch(() => null);
    const message = typeof result === "object" && result !== null && "message" in result ? String(result.message) : response.statusText;
    throw new Error(message);
  }
};

/** dev 서버에서만 업로드 API가 존재합니다. 배포본에서는 파일명 매칭 규칙을 그대로 씁니다. */
export const canUploadMedia = (): boolean => import.meta.env.DEV;
