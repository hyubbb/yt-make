import { staticFile } from "remotion";

/**
 * `@font-face` 선언을 인라인 `<style>` 태그로 삽입합니다.
 * CSS 파일에서 `url(/fonts/...)`를 쓰면 Remotion webpack이 build 시점에 파일을 해석하려다
 * 프로젝트 밖 절대 경로로 오해해 번들이 깨집니다. 인라인 스타일은 런타임에 브라우저가 그대로
 * 요청하므로 편집 화면(Vite)과 렌더러(Remotion) 어디서든 안전합니다.
 *
 * `staticFile()`은 이름 앞에 `/`를 붙여 웹 절대 경로를 만들어 주고, 두 환경 모두 `public/` 하위를
 * root로 서빙하므로 그대로 유효합니다.
 */
export const FontFaces = () => {
  const css = `
    @font-face {
      font-family: "DM Serif Text";
      src: url("${staticFile("fonts/DMSerifText-Regular.ttf")}") format("truetype");
      font-weight: 400;
      font-style: normal;
      font-display: block;
    }
    @font-face {
      font-family: "Noto Sans JP";
      src: url("${staticFile("fonts/NotoSansJP-VariableFont.ttf")}") format("truetype-variations");
      font-weight: 100 900;
      font-style: normal;
      font-display: block;
    }
  `;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
};
