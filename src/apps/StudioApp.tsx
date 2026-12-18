import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { AppIcon, Button, Icon, IconButton } from '../components/Controls';
import { todayLabel, uid } from '../lib/format';
import { TEMPLATES, buildDoc, parseParts, serializeParts, type ProjectParts } from '../lib/project';
import { withOsBridge } from '../lib/osBridge';
import type { AppFile } from '../types';

type Tab = 'html' | 'css' | 'js';
const TAB_LABEL: Record<Tab, string> = { html: 'HTML', css: 'CSS', js: 'JavaScript' };
const TAB_HINT: Record<Tab, string> = { html: '画面の中身を書きます', css: '見た目（色・大きさ・配置）を書きます', js: '動きや処理を書きます' };

export const appIdOf = (f: AppFile) => `proj-${f.id}`;
const runnable = (f: AppFile) => f.kind === 'project' || f.kind === 'html';

function partsOf(f: AppFile): ProjectParts {
  return f.kind === 'project' ? parseParts(f.content) : { html: f.content ?? '', css: '', js: '' };
}

function docOf(f: AppFile, p: ProjectParts): string {
  // 実行前に、<select> を OS のシートで選べるよう橋渡しを差し込む
  const doc = f.kind === 'project' ? buildDoc(p) : buildDoc({ html: p.html, css: '', js: '' });
  return withOsBridge(doc);
}

interface Draft {
  file: AppFile;
  parts: ProjectParts;
}

export function StudioApp() {
  const { state, dispatch } = useAppState();
  const { notify, confirm, openApp, params } = useUi();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [tab, setTab] = useState<Tab>('html');
  const [creating, setCreating] = useState(false);
  const [runDoc, setRunDoc] = useState<string | null>(null);
  const [runKey, setRunKey] = useState(0);
  const dirty = useRef(false);

  const openFile = (f: AppFile) => {
    dirty.current = false;
    setDraft({ file: f, parts: partsOf(f) });
    setTab('html');
    setRunDoc(null);
    setCreating(false);
  };

  const persist = (d: Draft) => {
    const content = d.file.kind === 'project' ? serializeParts(d.parts) : d.parts.html;
    dispatch({ type: 'saveFile', file: { ...d.file, content, size: content.length, updated: todayLabel() } });
  };

  useEffect(() => {
    if (!draft || !dirty.current) return;
    const t = window.setTimeout(() => persist(draft), 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  const paramId = params.studio;
  useEffect(() => {
    if (!paramId) return;
    const f = state.files.find(x => x.id === paramId);
    if (f) openFile(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramId]);

  const back = () => {
    if (draft && dirty.current) persist(draft);
    setDraft(null);
    setRunDoc(null);
  };

  const createProject = (templateId: string) => {
    const tpl = TEMPLATES.find(t => t.id === templateId) ?? TEMPLATES[0];
    const content = serializeParts(tpl);
    const file: AppFile = { id: uid('p'), name: tpl.name, kind: 'project', mime: 'application/x-workspace-project', size: content.length, dir: '/開発', updated: todayLabel(), content };
    dispatch({ type: 'saveFile', file });
    openFile(file);
  };

  const setField = (value: string) => {
    if (!draft) return;
    dirty.current = true;
    const key: Tab = draft.file.kind === 'project' ? tab : 'html';
    setDraft({ ...draft, parts: { ...draft.parts, [key]: value } as ProjectParts });
  };

  const onTabKey = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const el = e.currentTarget;
    const start = el.selectionStart;
    setField(el.value.slice(0, start) + '  ' + el.value.slice(el.selectionEnd));
    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = start + 2;
    });
  };

  const run = () => {
    if (!draft) return;
    setRunDoc(docOf(draft.file, draft.parts));
    setRunKey(k => k + 1);
  };

  const toggleRun = () => (runDoc ? setRunDoc(null) : run());

  const toggleInstall = () => {
    if (!draft) return;
    const appId = appIdOf(draft.file);
    if (state.installed.includes(appId)) {
      dispatch({ type: 'uninstall', id: appId });
      notify('ホームから外しました');
      return;
    }
    persist(draft);
    dispatch({ type: 'addShortcut', app: { id: appId, name: draft.file.name, icon: 'code', color: '#34a853', category: '開発', desc: '自作アプリ' } });
    notify(`「${draft.file.name}」をホームに追加しました`, { label: '開く', run: () => openApp(appId) });
  };

  const remove = async () => {
    if (!draft) return;
    const ok = await confirm({ title: 'ファイルを削除', message: `「${draft.file.name}」を削除します。`, confirmLabel: '削除', danger: true });
    if (!ok) return;
    dispatch({ type: 'deleteFile', id: draft.file.id });
    setDraft(null);
    setRunDoc(null);
  };

  if (!draft) {
    const projects = state.files.filter(f => f.kind === 'project');
    return (
      <div className="studio">
        <p className="sub">アプリを作ったり、コードを編集したりします。コードやHTMLのファイルは、ファイルアプリから開けます。</p>
        {creating ? (
          <div className="template-grid">
            {TEMPLATES.map(t => (
              <motion.button key={t.id} type="button" className="template-card" whileTap={{ scale: 0.98 }} onClick={() => createProject(t.id)}>
                <span className="studio-icon">
                  <Icon name={t.icon} />
                </span>
                <b>{t.name}</b>
                <small>{t.desc}</small>
              </motion.button>
            ))}
            <Button variant="text" onClick={() => setCreating(false)}>キャンセル</Button>
          </div>
        ) : (
          <Button icon="add" onClick={() => setCreating(true)}>新しいアプリ</Button>
        )}
        <div className="studio-list">
          {projects.length === 0 && <p className="empty">まだアプリがありません</p>}
          {projects.map(f => (
            <motion.button key={f.id} type="button" layout className="studio-item" whileTap={{ scale: 0.98 }} onClick={() => openFile(f)}>
              <AppIcon icon="code_blocks" color="#34a853" size={40} />
              <span className="studio-text">
                <b>{f.name}</b>
                <small>{state.installed.includes(appIdOf(f)) ? 'ホームに追加済み' : '未追加'} · /開発</small>
              </span>
              <Icon name="chevron_right" />
            </motion.button>
          ))}
        </div>
      </div>
    );
  }

  const file = draft.file;
  const single = file.kind !== 'project';
  const shownTab: Tab = single ? 'html' : tab;
  const installed = state.installed.includes(appIdOf(file));
  return (
    <div className="studio">
      <div className="row">
        <IconButton icon="arrow_back" label="一覧に戻る" onClick={back} />
        <input
          className="field studio-name"
          value={file.name}
          maxLength={40}
          aria-label="ファイル名"
          onChange={e => {
            dirty.current = true;
            setDraft({ ...draft, file: { ...file, name: e.target.value } });
          }}
        />
        <IconButton icon="delete" label="削除" onClick={remove} />
      </div>

      {!single && (
        <div className="studio-tabs" role="tablist" aria-label="ファイル">
          {(['html', 'css', 'js'] as Tab[]).map(t => (
            <button key={t} type="button" role="tab" aria-selected={shownTab === t} className={`chip ${shownTab === t ? 'sel' : ''}`} onClick={() => setTab(t)}>
              {TAB_LABEL[t]}
            </button>
          ))}
        </div>
      )}
      <p className="sub">{single ? `${file.kind === 'html' ? 'HTML' : 'テキスト・コード'}ファイルの編集` : TAB_HINT[shownTab]}</p>
      <textarea
        className="field area mono code-area"
        value={draft.parts[shownTab]}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-label={single ? file.name : TAB_LABEL[shownTab]}
        onChange={e => setField(e.target.value)}
        onKeyDown={onTabKey}
      />

      <div className="row wrap studio-actions">
        {runnable(file) && (
          <>
            <Button icon={runDoc ? 'stop' : 'play_arrow'} onClick={toggleRun}>{runDoc ? '実行を止める' : '実行'}</Button>
            <IconButton icon="refresh" label="再読み込み" onClick={run} />
          </>
        )}
        {file.kind === 'project' && (
          <Button variant="tonal" icon={installed ? 'remove_circle' : 'add_to_home_screen'} onClick={toggleInstall}>
            {installed ? 'ホームから外す' : 'ホームに追加'}
          </Button>
        )}
        {installed && (
          <Button variant="outlined" icon="open_in_new" onClick={() => openApp(appIdOf(file))}>起動</Button>
        )}
      </div>
      <p className="sub">編集内容は自動で保存されます。実行したアプリは外部への通信やブラウザの保存領域（localStorage）が使えません。</p>

      {runDoc && <iframe key={runKey} className="preview-frame" title="プレビュー" sandbox="allow-scripts" srcDoc={runDoc} />}
    </div>
  );
}

export function ProjectView({ id }: { id: string }) {
  const { state } = useAppState();
  const file = state.files.find(f => appIdOf(f) === id);
  if (!file) return <p className="empty">アプリが見つかりません</p>;
  return <iframe className="project-frame" title={file.name} sandbox="allow-scripts" srcDoc={docOf(file, partsOf(file))} />;
}
