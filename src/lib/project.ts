export interface ProjectParts {
  html: string;
  css: string;
  js: string;
}

export interface Template extends ProjectParts {
  id: string;
  name: string;
  desc: string;
  icon: string;
}

export const TEMPLATES: Template[] = [
  {
    id: 'blank',
    name: '空のアプリ',
    desc: '白紙から作ります',
    icon: 'note_add',
    html: '<h1>こんにちは</h1>\n<p>ここに内容を書きます。</p>',
    css: 'body { font-family: sans-serif; padding: 24px; }\nh1 { font-weight: 400; }',
    js: '',
  },
  {
    id: 'counter',
    name: 'カウンター',
    desc: 'ボタンで数を数えます',
    icon: 'exposure_plus_1',
    html: '<p id="count">0</p>\n<button id="plus">+1</button>',
    css: 'body { font-family: sans-serif; display: grid; place-items: center; min-height: 100vh; margin: 0; }\n#count { font-size: 64px; }\nbutton { height: 48px; padding: 0 28px; border: 0; border-radius: 24px; background: #1a73e8; color: #fff; font-size: 16px; }',
    js: "const count = document.getElementById('count');\ndocument.getElementById('plus').addEventListener('click', () => {\n  count.textContent = Number(count.textContent) + 1;\n});",
  },
  {
    id: 'memo',
    name: 'メモ',
    desc: '文字数を数える簡単なメモ',
    icon: 'edit_note',
    html: '<textarea id="memo" placeholder="メモを書く"></textarea>\n<p id="len">0 文字</p>',
    css: 'body { font-family: sans-serif; margin: 0; padding: 16px; }\ntextarea { width: 100%; height: 60vh; border: 1px solid #c4c6d0; border-radius: 12px; padding: 12px; font: 16px/1.6 sans-serif; box-sizing: border-box; }',
    js: "const memo = document.getElementById('memo');\nconst len = document.getElementById('len');\nmemo.addEventListener('input', () => {\n  len.textContent = memo.value.length + ' 文字';\n});",
  },
];

const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function parseParts(content?: string): ProjectParts {
  try {
    const p = JSON.parse(content ?? '{}') as Record<string, unknown>;
    return { html: str(p.html), css: str(p.css), js: str(p.js) };
  } catch {
    return { html: '', css: '', js: '' };
  }
}

export const serializeParts = (p: ProjectParts) => JSON.stringify({ html: p.html, css: p.css, js: p.js });

export function buildDoc(p: ProjectParts): string {
  if (/<html[\s>]/i.test(p.html)) return p.html;
  return [
    '<!doctype html>',
    '<html lang="ja">',
    '<head>',
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    '<style>',
    p.css,
    '</style>',
    '</head>',
    '<body>',
    p.html,
    '<script>',
    p.js,
    '</script>',
    '</body>',
    '</html>',
  ].join('\n');
}
