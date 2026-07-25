import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";
import { editorExportSchema } from "../src/types.js";

const EDITOR_EXPORT_PATH = "generated/editor.json";
const MUSIC_DIRECTORY = "public/music";
const BACKGROUND_DIRECTORY = "public/background";

const MUSIC_EXTENSIONS = new Set([".mp3", ".wav", ".m4a", ".aac"]);
const BACKGROUND_EXTENSIONS = new Set([".mp4", ".mov", ".webm", ".jpg", ".jpeg", ".png", ".webp"]);

const readBody = async (request: IncomingMessage): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => resolve(Buffer.concat(chunks)));
    request.on("error", reject);
  });

/**
 * 저장 폴더를 고르는 네이티브 대화상자.
 * 브라우저는 폴더의 실제 경로를 알려주지 않으므로, 서버가 macOS 대화상자를 띄워 경로를 받아 옵니다.
 */
const chooseFolder = async (): Promise<string> =>
  new Promise((resolve, reject) => {
    const child = spawn("osascript", ["-e", 'POSIX path of (choose folder with prompt "영상을 저장할 폴더를 고르세요")']);
    let output = "";
    let error = "";

    child.stdout.on("data", (chunk: Buffer) => (output += chunk.toString("utf8")));
    child.stderr.on("data", (chunk: Buffer) => (error += chunk.toString("utf8")));
    child.on("error", () => reject(new Error("폴더 선택 대화상자를 열 수 없습니다. 경로를 직접 입력해 주세요.")));
    child.on("close", (code) => {
      if (code === 0) {
        resolve(output.trim());
        return;
      }
      // 사용자가 취소하면 osascript가 -128로 끝납니다.
      reject(new Error(error.includes("-128") ? "취소했습니다." : "폴더를 고르지 못했습니다."));
    });
  });

type RenderProgress = {
  running: boolean;
  ratio: number;
  label: string;
  /** 가장 최근에 성공적으로 만든 결과 파일의 절대 경로. */
  lastRenderedPath: string | null;
  /** 가장 최근 성공 렌더의 완료 시각(ISO). */
  lastCompletedAt: string | null;
  /** 가장 최근 실패·취소 메시지. 성공하면 다시 null. */
  lastError: string | null;
};

// ponytail: 로컬 단일 사용자 도구라 진행 상황은 모듈 변수 하나로 충분합니다.
const progress: RenderProgress = {
  running: false,
  ratio: 0,
  label: "",
  lastRenderedPath: null,
  lastCompletedAt: null,
  lastError: null
};

/** 현재 돌고 있는 자식 프로세스. 취소용. detached 그룹으로 spawn하므로 그룹 전체를 kill 합니다. */
let currentChild: ChildProcess | null = null;

type RenderOptions = {
  readonly repeat: number;
  readonly outputDirectory: string;
};

type RenderResult = {
  readonly path: string;
  readonly cancelled: boolean;
};

/**
 * 렌더 결과 파일명에는 시각이 붙으므로 스크립트가 알려 주는 경로를 그대로 읽어 돌려줍니다.
 * 자식은 `detached: true`로 새 프로세스 그룹으로 띄워, 취소 시 그룹 전체를 kill 합니다.
 * `npm run render`는 다시 `tsx` 등의 손자 프로세스를 만들어 orphan이 될 수 있기 때문입니다.
 */
const runRender = async ({ repeat, outputDirectory }: RenderOptions): Promise<RenderResult> =>
  new Promise((resolve, reject) => {
    const child = spawn("npm", ["run", "render"], {
      stdio: ["inherit", "pipe", "inherit"],
      shell: false,
      detached: true,
      env: { ...process.env, PLAYLIST_REPEAT: String(repeat), PLAYLIST_OUTPUT_DIR: outputDirectory }
    });
    currentChild = child;
    let renderedPath = "";

    child.stdout.on("data", (chunk: Buffer) => {
      const text = chunk.toString("utf8");

      for (const line of text.split("\n")) {
        const progressMatch = /^PROGRESS:([\d.]+):(.*)$/.exec(line.trim());
        if (progressMatch?.[1] !== undefined) {
          progress.ratio = Number(progressMatch[1]);
          progress.label = progressMatch[2] ?? "";
          continue;
        }

        const renderedMatch = /^RENDERED:(.+)$/.exec(line.trim());
        if (renderedMatch?.[1] !== undefined) {
          renderedPath = renderedMatch[1].trim();
          continue;
        }

        if (line.trim().length > 0) {
          process.stdout.write(`${line}\n`);
        }
      }
    });

    child.on("error", (error) => {
      currentChild = null;
      reject(error);
    });
    child.on("close", (code, signal) => {
      currentChild = null;
      // 사용자가 취소하면 그룹 전체에 SIGTERM을 보내므로 signal이 붙어 옵니다.
      if (signal !== null) {
        resolve({ path: "", cancelled: true });
        return;
      }
      if (code === 0) {
        resolve({ path: renderedPath, cancelled: false });
        return;
      }
      reject(new Error(`npm run render 실패 (exit ${code})`));
    });
  });

/**
 * 현재 자식 프로세스와 그 하위(tsx, node, Chromium 등)를 함께 종료합니다.
 * SIGTERM만으로는 tsx 아래의 node/Chromium이 잘 안 죽는 경우가 있어 3초 뒤 SIGKILL로
 * 강제 종료를 예약합니다. 그 사이에 정상 종료되면 두 번째 kill은 ESRCH로 조용히 실패합니다.
 */
const CANCEL_FORCE_KILL_MS = 3000;

const cancelCurrentRender = (): boolean => {
  const child = currentChild;
  if (child === null || child.pid === undefined) {
    return false;
  }
  const pid = child.pid;
  try {
    // 음수 pid는 프로세스 그룹 전체를 대상으로 합니다. detached 자식이 그룹 리더.
    process.kill(-pid, "SIGTERM");
  } catch {
    return false;
  }
  setTimeout(() => {
    try {
      // 존재 확인. ESRCH면 이미 정리됨.
      process.kill(-pid, 0);
      process.kill(-pid, "SIGKILL");
    } catch {
      // 이미 죽음.
    }
  }, CANCEL_FORCE_KILL_MS);
  return true;
};

const sendJson = (response: ServerResponse, status: number, message: string): void => {
  response.statusCode = status;
  response.setHeader("content-type", "application/json");
  response.end(JSON.stringify({ message }));
};

/** 브라우저가 준 이름에서 경로를 제거하고 허용 확장자인지 확인합니다. */
const safeFileName = (rawName: string, allowed: ReadonlySet<string>): string | null => {
  const fileName = path.basename(rawName).replace(/^\.+/, "");
  if (fileName.length === 0 || !allowed.has(path.extname(fileName).toLowerCase())) {
    return null;
  }
  return fileName;
};

/** 배경은 한 번에 하나만 쓰므로 기존 배경 파일을 지우고 새로 넣습니다. */
const clearBackgroundDirectory = async (): Promise<void> => {
  const entries = await readdir(BACKGROUND_DIRECTORY, { withFileTypes: true }).catch(() => []);
  await Promise.all(
    entries
      .filter((entry) => entry.isFile() && BACKGROUND_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
      .map((entry) => rm(path.join(BACKGROUND_DIRECTORY, entry.name)))
  );
};

const handleUpload = async (request: IncomingMessage): Promise<string> => {
  const url = new URL(request.url ?? "", "http://localhost");
  const target = url.searchParams.get("target");
  const rawName = url.searchParams.get("name") ?? "";

  if (target !== "music" && target !== "background") {
    throw new Error("target은 music 또는 background여야 합니다.");
  }

  const directory = target === "music" ? MUSIC_DIRECTORY : BACKGROUND_DIRECTORY;
  const fileName = safeFileName(rawName, target === "music" ? MUSIC_EXTENSIONS : BACKGROUND_EXTENSIONS);

  if (fileName === null) {
    throw new Error(`지원하지 않는 파일입니다: ${rawName}`);
  }

  const body = await readBody(request);
  await mkdir(directory, { recursive: true });

  if (target === "background") {
    await clearBackgroundDirectory();
  }

  await writeFile(path.join(directory, fileName), body);
  return path.join(directory, fileName);
};

/**
 * dev 서버 전용 API.
 * 브라우저는 로컬 파일의 절대 경로를 알 수 없어서, 렌더러가 파일을 찾으려면
 * 바이트를 그대로 올려 public 폴더에 두는 수밖에 없습니다.
 * Chromium과 FFmpeg이 필요한 렌더도 여기서만 동작합니다.
 */
export const devApiPlugin = (): Plugin => ({
  name: "playlist-dev-api",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use("/api/upload", (request, response, next) => {
      if (request.method !== "POST") {
        next();
        return;
      }

      void handleUpload(request).then(
        (savedPath) => sendJson(response, 200, savedPath),
        (error: unknown) => sendJson(response, 400, error instanceof Error ? error.message : "업로드 실패")
      );
    });

    server.middlewares.use("/api/pick-folder", (request, response, next) => {
      if (request.method !== "POST") {
        next();
        return;
      }

      void chooseFolder().then(
        (folder) => sendJson(response, 200, folder),
        (error: unknown) => sendJson(response, 400, error instanceof Error ? error.message : "폴더 선택 실패")
      );
    });

    // 편집 화면이 1초마다 물어 보는 진행 상황입니다.
    // 브라우저가 새로고침으로 열려도 이 응답을 보고 진행 중 상태·최근 결과를 되찾습니다.
    server.middlewares.use("/api/render/progress", (request, response) => {
      response.statusCode = 200;
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify(progress));
    });

    server.middlewares.use("/api/render/cancel", (request, response, next) => {
      if (request.method !== "POST") {
        next();
        return;
      }

      if (!progress.running) {
        sendJson(response, 404, "취소할 렌더가 없습니다.");
        return;
      }
      const killed = cancelCurrentRender();
      sendJson(response, killed ? 200 : 500, killed ? "취소 요청을 보냈습니다." : "취소에 실패했습니다.");
    });

    server.middlewares.use("/api/render", (request, response, next) => {
      if (request.method !== "POST") {
        next();
        return;
      }

      void (async () => {
        if (progress.running) {
          sendJson(response, 409, "이미 렌더링이 진행 중입니다.");
          return;
        }

        progress.running = true;
        progress.ratio = 0;
        progress.label = "시작하는 중";
        progress.lastError = null;
        try {
          const url = new URL(request.url ?? "", "http://localhost");
          const repeat = Number(url.searchParams.get("repeat") ?? "1");
          const outputDirectory = url.searchParams.get("outputDir") ?? "";
          const editorExport = editorExportSchema.parse(JSON.parse((await readBody(request)).toString("utf8")));
          await mkdir(path.dirname(EDITOR_EXPORT_PATH), { recursive: true });
          await writeFile(EDITOR_EXPORT_PATH, `${JSON.stringify(editorExport, null, 2)}\n`);
          const result = await runRender({ repeat: Number.isFinite(repeat) ? repeat : 1, outputDirectory });

          if (result.cancelled) {
            progress.lastError = "사용자가 취소했습니다.";
            sendJson(response, 499, "취소됨");
            return;
          }

          progress.lastRenderedPath = result.path.length > 0 ? result.path : progress.lastRenderedPath;
          progress.lastCompletedAt = new Date().toISOString();
          sendJson(response, 200, result.path.length > 0 ? result.path : "output/");
        } catch (error) {
          progress.lastError = error instanceof Error ? error.message : "알 수 없는 오류";
          sendJson(response, 500, progress.lastError);
        } finally {
          progress.running = false;
        }
      })();
    });
  }
});
