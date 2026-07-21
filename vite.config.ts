import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { devApiPlugin } from "./scripts/devApiPlugin.js";

export default defineConfig({
  plugins: [react(), tailwindcss(), devApiPlugin()],
  server: {
    port: 5173,
    strictPort: false,
    watch: {
      // 업로드와 렌더가 이 폴더들에 파일을 씁니다.
      // 감시 대상으로 두면 Vite가 페이지를 새로고침해 편집 중이던 상태가 날아갑니다.
      // 코드가 아니라 미디어 파일이라 HMR도 필요 없습니다. chokidar는 절대 경로로 비교합니다.
      // dist는 npm run render가 매번 tsc로 다시 씁니다.
      ignored: ["public", "generated", "output", "dist", "dist-ui", ".omc"].map((directory) => path.resolve(directory, "**"))
    }
  },
  // 첫 로드 때 의존성 재최적화로 페이지가 한 번 새로고침되는 것을 막습니다.
  optimizeDeps: {
    include: ["react", "react-dom", "react-dom/client", "@tanstack/react-query", "lucide-react", "zod"]
  },
  build: {
    outDir: "dist-ui"
  }
});
