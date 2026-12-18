import { useEffect, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { AppIcon, Button, Icon, IconButton } from '../components/Controls';
import { uid } from '../lib/format';
import { TEMPLATES, buildDoc } from '../lib/project';
import type { Project } from '../types';

type Tab = 'html' | 'css' | 'js';
const TAB_LABEL: Record<Tab, string> = { html: 'HTML', css: 'CSS', js: 'JavaScript' };
const TAB_HINT: Record<Tab, string> = { html: '画面の中身を書きます', css: '見た目（色・大きさ・配置）を書きます', js: '動きや処理を書きます' };
export const appIdOf = (p: Project) => `proj-${p.id}`;

export function StudioApp() {
  const { state, dispatch } = useAppState();
  const { notify, confirm, openApp } = useUi();
  const [draft, setDraft] = useState<Project | null>(null);
  const [tab, setTab] = useState<Tab>('html');
  const [creating, setCreating] = useState(false);
  const [runDoc, setRunDoc] = useState<string | null>(null);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    if (!draft) return;
    const t = window.setTimeout(() => dispatch({ type: 'saveProject', project: draft }), 400);
    return () => window.clearTimeout(t);
  }, [draft, dispatch]);

  const open = (p: Project) => {
    setDraft(p);
    setTab('html');
    setRunDoc(null);
    setCreating(false);
  };

  const back = () => {
    if (draft) dispatch({ type: 'saveProject', project: draft });
    setDraft(null);
    setRunDoc(null);
  };

  const createFrom = (templateId: string) => {
    const tpl = TEMPLATES.find(t => t.id === templateId) ?? TEMPLATES[0];
    const project: Project = { id: uid('p'), name: tpl.name, html: tpl.html, css: tpl.css, js: tpl.js };
    dispatch({ type: 'saveProject', project });
    open(project);
  };

  const setField = (value: string) => setDraft(d => (d ? ({ ...d, [tab]: value } as Project) : d));

  const onTabKey = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const el = e.currentTarget;
    const start = el.selectionStart;
    const next = el.value.slice(0, start) + '  ' + el.value.slice(el.selectionEnd);
    setField(next);
    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = start + 2;
    });
  };

  const run = () => {
    if (!draft) return;
    setRunDoc(buildDoc(draft));
    setRunKey(k => k + 1);
  };

  const toggleRun = () => (runDoc ? setRunDoc(null) : run());

  const toggleInstall = () => {
    if (!draft) return;
    dispatch({ type: 'saveProject', project: draft });
    const appId = appIdOf(draft);
    if (state.installed.includes(appId)) {
      dispatch({ type: 'uninstall', id: appId });
      notify('ホームから外しました');
      return;
    }
    dispatch({ type: 'addShortcut', app: { id: appId, name: draft.name, icon: 'code', color: '#34a853', category: '開発', desc: '自作アプリ' } });
    notify(`「${draft.name}」をホームに追加しました`, { label: '開く', run: () => openApp(appId) });
  };

  const remove = async () => {
    if (!draft) return;
    const ok = await confirm({ title: 'アプリを削除', message: `「${draft.name}」を削除します。ホームからも外れます。`, confirmLabel: '削除', danger: true });
    if (!ok) return;
    dispatch({ type: 'deleteProject', id: draft.id });
    setDraft(null);
    setRunDoc(null);
  };

  if (!draft) {
    return (
      <div className="studio">
        <p className="sub">HTML・CSS・JavaScriptで作ったアプリを、ホームに追加して使えます。</p>
        {creating ? (
          <div className="template-grid">
            {TEMPLATES.map(t => (
              <motion.button key={t.id} type="button" className="template-card" whileTap={{ scale: 0.98 }} onClick={() => createFrom(t.id)}>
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
          {state.projects.length === 0 && <p className="empty">まだアプリがありません</p>}
          {state.projects.map(p => {
            const on = state.installed.includes(appIdOf(p));
            return (
              <motion.button key={p.id} type="button" layout className="studio-item" whileTap={{ scale: 0.98 }} onClick={() => open(p)}>
                <AppIcon icon="code_blocks" color="#34a853" size={40} />
                <span className="studio-text">
                  <b>{p.name}</b>
                  <small>{on ? 'ホームに追加済み' : '未追加'}</small>
                </span>
                <Icon name="chevron_right" />
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  }

  const installed = state.installed.includes(appIdOf(draft));
  return (
    <div className="studio">
      <div className="row">
        <IconButton icon="arrow_back" label="一覧に戻る" onClick={back} />
        <input className="field studio-name" value={draft.name} maxLength={24} aria-label="アプリ名" onChange={e => setDraft(d => (d ? { ...d, name: e.target.value } : d))} />
        <IconButton icon="delete" label="削除" onClick={remove} />
      </div>

      <div className="studio-tabs" role="tablist" aria-label="ファイル">
        {(['html', 'css', 'js'] as Tab[]).map(t => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={`chip ${tab === t ? 'sel' : ''}`} onClick={() => setTab(t)}>
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>
      <p className="sub">{TAB_HINT[tab]}</p>
      <textarea
        className="field area mono code-area"
        value={draft[tab]}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-label={TAB_LABEL[tab]}
        onChange={e => setField(e.target.value)}
        onKeyDown={onTabKey}
      />

      <div className="row wrap studio-actions">
        <Button icon={runDoc ? 'stop' : 'play_arrow'} onClick={toggleRun}>{runDoc ? '実行を止める' : '実行'}</Button>
        <IconButton icon="refresh" label="再読み込み" onClick={run} />
        <Button variant="tonal" icon={installed ? 'remove_circle' : 'add_to_home_screen'} onClick={toggleInstall}>
          {installed ? 'ホームから外す' : 'ホームに追加'}
        </Button>
        {installed && (
          <Button variant="outlined" icon="open_in_new" onClick={() => openApp(appIdOf(draft))}>
            起動
          </Button>
        )}
      </div>
      <p className="sub">編集内容は自動で保存されます。実行したアプリは外部への通信やブラウザの保存領域（localStorage）が使えません。</p>

      {runDoc && <iframe key={runKey} className="preview-frame" title="プレビュー" sandbox="allow-scripts" srcDoc={runDoc} />}
    </div>
  );
}

export function ProjectView({ id }: { id: string }) {
  const { state } = useAppState();
  const project = state.projects.find(p => appIdOf(p) === id);
  if (!project) return <p className="empty">アプリが見つかりません</p>;
  return <iframe className="project-frame" title={project.name} sandbox="allow-scripts" srcDoc={buildDoc(project)} />;
}
