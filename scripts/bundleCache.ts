import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import type { WebpackConfiguration } from "@remotion/bundler";


/**
 * Remotion 번들 결과를 재사용해 준비 단계를 줄입니다.
 * 소스 파일의 mtime을 해시로 요약해 두고, 값이 그대로면 지난 번 산출물(`generated/remotion-bundle`)을
 * 다시 씁니다. 코드가 바뀌면 자동으로 무효화되어 재번들합니다.
 */

const BUNDLE_DIRECTORY = "generated/remotion-bundle";
const STAMP_PATH = "generated/remotion-bundle.stamp";
const WATCHED_ROOTS = ["src", "public", "playlist.config.ts"] as const;
const IGNORED_DIRECTORIES = new Set(["node_modules", ".git", "dist", "dist-ui", ".omc", ".gjc"]);

type BundleWithCacheInput = {
  readonly entryPoint: string;
  readonly webpackOverride: (config: WebpackConfiguration) => WebpackConfiguration;
};

/** 감시 대상 파일들의 (경로, mtime, 크기)를 모아 하나의 문자열 지문으로 만듭니다. */
const collectStamp = async (): Promise<string> => {
  const entries: string[] = [];

  const walk = async (target: string): Promise<void> => {
    const info = await stat(target).catch(() => null);
    if (info === null) {
      return;
    }
    if (info.isFile()) {
      entries.push(`${target}\t${info.mtimeMs}\t${info.size}`);
      return;
    }
    if (!info.isDirectory()) {
      return;
    }
    const items = await readdir(target);
    await Promise.all(
      items.map(async (item) => {
        if (IGNORED_DIRECTORIES.has(item)) {
          return;
        }
        await walk(path.join(target, item));
      })
    );
  };

  await Promise.all(WATCHED_ROOTS.map((root) => walk(root)));
  entries.sort();
  return createHash("sha1").update(entries.join("\n")).digest("hex");
};

const readStoredStamp = async (): Promise<string | null> => {
  if (!existsSync(STAMP_PATH) || !existsSync(BUNDLE_DIRECTORY)) {
    return null;
  }
  try {
    return (await readFile(STAMP_PATH, "utf8")).trim();
  } catch {
    return null;
  }
};

/**
 * 캐시가 유효하면 기존 번들 폴더 경로를 그대로 돌려주고,
 * 아니면 새로 번들해 폴더에 쓰고 지문을 남깁니다.
 * Remotion의 `serveUrl`은 http/https 아닌 값을 로컬 폴더로 인식합니다.
 */
export const bundleWithCache = async ({ entryPoint, webpackOverride }: BundleWithCacheInput): Promise<string> => {
  const stamp = await collectStamp();
  const stored = await readStoredStamp();

  if (stored === stamp) {
    return path.resolve(BUNDLE_DIRECTORY);
  }

  await mkdir(path.dirname(BUNDLE_DIRECTORY), { recursive: true });
  // bundle()은 outDir이 이미 있으면 안 지웁니다. 안전하게 매번 새로 씁니다.
  const serveUrl = await bundle({
    entryPoint: path.resolve(entryPoint),
    outDir: path.resolve(BUNDLE_DIRECTORY),
    webpackOverride
  });

  await writeFile(STAMP_PATH, `${stamp}\n`);
  return serveUrl;
};
