# 렌더 취소 버튼과 재접속 시 상태 복원

날짜: 2026-07-25

## 배경

렌더는 dev 서버(Vite Node 프로세스)의 자식으로 spawn되기 때문에, 브라우저를 닫거나 새로고침해도 계속 진행된다. 이건 결과 파일이 안 날아가는 장점이지만 두 개 문제가 있었다.

1. **취소할 방법이 없다.** 실수로 x2 렌더를 눌러 30분짜리 렌더가 시작되면 `Ctrl+C`로 dev 서버 자체를 죽이는 것 말고는 멈출 방법이 없다.
2. **재접속 시 결과 파일 경로가 사라진다.** 렌더 도중 브라우저 닫으면 성공한 결과의 경로가 UI에 안 남고, 나중에 다시 접속해도 어디에 저장됐는지 알 수 없다.

## 처리

### 서버(`scripts/devApiPlugin.ts`)

**`RenderProgress`에 상태 필드 추가**

```ts
{
  running, ratio, label,
  lastRenderedPath: string | null,
  lastCompletedAt: string | null,   // ISO
  lastError: string | null
}
```

브라우저는 `/api/render/progress`를 폴링해서 이 값들을 그대로 UI로 옮긴다.

**자식 프로세스를 `detached: true`로 spawn**

`spawn("npm", ["run", "render"], { detached: true, … })`. 자식이 새 프로세스 그룹의 리더가 되어, 그 하위로 파생되는 tsx/node/Chromium이 모두 같은 pgid에 묶인다.

**`POST /api/render/cancel` 신규 엔드포인트**

```ts
process.kill(-pid, "SIGTERM");
// 3초 뒤에도 살아 있으면 SIGKILL
setTimeout(() => {
  try { process.kill(-pid, 0); process.kill(-pid, "SIGKILL"); }
  catch { /* 이미 죽음 */ }
}, 3000);
```

음수 pid는 프로세스 그룹 전체를 대상으로 한다. SIGTERM으로 정중히 요청하고, 남아 있으면 SIGKILL로 커널이 강제 종료.

**`runRender`의 종료 처리**

`child.on("close", (code, signal) => …)`에서 signal이 붙어 오면 (SIGTERM/SIGKILL로 죽었으면) cancelled로 resolve. 아니면 exit code로 성공·실패 판단. cancelled면 서버가 HTTP 499로 응답하고 `progress.lastError = "사용자가 취소했습니다."`를 남긴다.

**성공 시 상태 저장**

```ts
progress.lastRenderedPath = result.path;
progress.lastCompletedAt = new Date().toISOString();
progress.lastError = null;
```

이 값들은 dev 서버가 살아 있는 한 유지되므로, 브라우저를 다시 열면 마운트 시 한 번 폴링해서 UI에 복원한다.

### 클라이언트(`src/widgets/editor-shell/ui/ExportPanel.tsx`)

- `isRendering` 로컬 상태를 없애고 `progress.running`을 진실의 원본으로 사용.
- 마운트 시 `/api/render/progress` 한 번 호출해서 다른 탭 렌더/이전 결과를 복원.
- `progress.running`일 때만 진행률 막대와 **취소 버튼** 노출.
- `progress.lastRenderedPath`가 있으면 카드로 결과 경로와 완료 시각 표시.
- `progress.lastError`가 있으면 붉은 텍스트로 표시.
- fetch 실패 메시지를 "요청이 끊겼습니다 (서버는 계속 렌더 중일 수 있음)"로 명시해 오해를 줄임.

## 검증

**서버 API**

```text
GET  /api/render/progress
  → {"running":false,"ratio":0,"label":"","lastRenderedPath":null,"lastCompletedAt":null,"lastError":null}
POST /api/render/cancel   (렌더 없음)
  → 404 {"message":"취소할 렌더가 없습니다."}
```

**프로세스 그룹 종료 e2e**

격리 폴더에서 `npm run render`를 detached spawn 하고 2초 뒤 프로세스 그룹에 SIGTERM 보내는 스크립트로 재현.

```text
spawned pid: 10911
--- sending SIGTERM to group -10911
Error: Navigation failed because browser has disconnected!   (tsx가 SIGTERM 받고 종료)
=== close event: code= null signal= SIGTERM
=== leftover procs: none
```

SIGTERM 만으로 tsx/node/Chromium이 모두 정리되어 SIGKILL 폴백은 발동하지 않았다. 폴백은 Chromium이 특정 상태에서 SIGTERM을 못 처리할 때의 안전장치로만 대기.

**정적 검사**

typecheck / lint / test(24) / build 모두 통과.

## 결과 요약

| 상황 | 이전 | 지금 |
|---|---|---|
| 렌더 중 실수로 시작된 x2 취소 | Dev 서버 Ctrl+C밖에 없음 | `내보내기 > 렌더 취소` 버튼 한 번 |
| 브라우저 닫았다 다시 열기 | 마지막 결과 경로가 UI에서 사라짐 | 마운트 시 서버 상태 폴링해 그대로 복원 |
| 다른 탭에서 시작한 렌더 | 이 탭에서는 안 보임 | 이 탭에서도 진행률·취소 버튼 표시 |
| 실패·취소 사유 | 없음 | `progress.lastError`로 상시 노출 |

## 반복하지 말 것

첫 시도에서 SIGTERM만으로는 tsx 아래 Chromium이 안 죽는 케이스가 있었다. 프로세스 그룹 kill이라도 자식 프로세스가 signal handler로 무시하거나 blocking 상태면 정리 안 됨. `SIGTERM → 3초 SIGKILL 폴백` 조합이 정답. 앞으로 자식 프로세스 취소 로직을 짤 때는 항상 SIGKILL 폴백까지 세팅할 것.
