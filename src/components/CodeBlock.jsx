import Prism from "prismjs";
import "prismjs/themes/prism-tomorrow.css";
export default function CodeBlock({ code, tab }) {
  const language = { html: "markup", js: "javascript", css: "css" }[tab];
  return (
    <pre tabIndex={0}>
      {code.length > 60000 ? (
        code
      ) : (
        <code
          dangerouslySetInnerHTML={{
            __html: Prism.highlight(code, Prism.languages[language], language),
          }}
        />
      )}
    </pre>
  );
}
