import { useState } from 'react';
import { motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Button, Icon, IconButton } from '../components/Controls';
import { uid } from '../lib/format';
import type { Project } from '../types';

const TEMPLATE = [
  '<!doctype html>',
  '<html lang="ja">',
  '<head>',
  '<meta charset="utf-8" />',
  '<meta name="viewport" content="width=device-width, initial-scale=1" />',
  '<style>',
  'body { font-family: sans-serif; margin: 0; padding: 24px; background: #f8f9fd; color: #1b1b1f; }',
  'h1 { font-size: 24px; font-weight: 400; }',
  'button { height: 40px; padding: 0 20px; border: 0; border-radius: 20px; background: #1a73e8; color: #fff; font: 500 14px sans-serif; }',
  '</style>',
  '</head>',
  '<body>',
  '<h1>こんにちは</h1>',
  '<p id="count">0</p>',
  '<button onclick="const c = document.getElementById(\'count\'); c.textContent = Number(c.textContent) + 1">+1</button>',
  '</body>',
  '</html>',
].join('\n');

export function StudioApp() {
  const { state, dispatch } = useAppState();
  const { notify, confirm, openApp } = useUi();
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState(TEMPLATE);
  const [showRun, setShowRun] = useState(false);

  const edit = (p?: Project) => {
    setEditId(p ? p.id : 'new');
    setName(p ? p.name : '新しいアプリ');
    setCode(p ? p.code : TEMPLATE);
    setShowRun(false);
  };

  const save = (): Project => {
    const id = editId && editId !== 'new' ? editId : uid('p');
    const project: Project = { id, name: name.trim() || '無題のアプリ', code };
    dispatch({ type: 'saveProject', project });
    setEditId(id);
    notify('保存しました');
    return project;
  };

  const install = () => {
    const p = save();
    const appId = `proj-${p.id}`;
    if (state.installed.includes(appId)) {
      notify('すでにホームにあります');
      return;
    }
    dispatch({ type: 'addShortcut', app: { id: appId, name: p.name, icon: 'code', color: '#34a853', category: '開発', desc: '自作アプリ' } });
    notify(`「${p.name}」をホームに追加しました`, { label: '開く', run: () => openApp(appId) });
  };

  const remove = async () => {
    if (!editId || editId === 'new') {
      setEditId(null);
      return;
    }
    const ok = await confirm({ title: 'アプリを削除', message: `「${name}」のプロジェクトを削除します。`, confirmLabel: '削除', danger: true });
    if (!ok) return;
    dispatch({ type: 'deleteProject', id: editId });
    setEditId(null);
  };

  if (editId === null) {
    return (
      <div className="studio">
        <p className="sub">HTML・CSS・JavaScriptで作ったアプリを、ホームに追加して使えます。</p>
        <Button icon="add" onClick={() => edit()}>新しいアプリ</Button>
        <div className="studio-list">
          {state.projects.length === 0 && <p className="empty">まだアプリがありません</p>}
          {state.projects.map(p => (
            <motion.button key={p.id} type="button" layout className="studio-item" whileTap={{ scale: 0.98 }} onClick={() => edit(p)}>
              <span className="studio-icon">
                <Icon name="code_blocks" />
              </span>
              <span className="studio-text">
                <b>{p.name}</b>
                <small>{state.installed.includes(`proj-${p.id}`) ? 'ホームに追加済み' : '未追加'}</small>
              </span>
              <Icon name="chevron_right" />
            </motion.button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="studio">
      <div className="row">
        <IconButton icon="arrow_back" label="一覧に戻る" onClick={() => setEditId(null)} />
        <span className="grow" />
        <IconButton icon="delete" label="削除" onClick={remove} />
      </div>
      <input className="field" value={name} maxLength={24} aria-label="アプリ名" onChange={e => setName(e.target.value)} />
      <textarea className="field area mono code-area" value={code} spellCheck={false} aria-label="コード" onChange={e => setCode(e.target.value)} />
      <div className="row wrap">
        <Button variant="tonal" icon="save" onClick={() => save()}>保存</Button>
        <Button variant="outlined" icon={showRun ? 'stop' : 'play_arrow'} onClick={() => setShowRun(v => !v)}>
          {showRun ? 'プレビューを閉じる' : '実行'}
        </Button>
        <Button icon="add_to_home_screen" onClick={install}>ホームに追加</Button>
      </div>
      {showRun && <iframe className="preview-frame" title="プレビュー" sandbox="allow-scripts" srcDoc={code} />}
    </div>
  );
}

export function ProjectView({ id }: { id: string }) {
  const { state } = useAppState();
  const project = state.projects.find(p => `proj-${p.id}` === id);
  if (!project) return <p className="empty">アプリが見つかりません</p>;
  return <iframe className="project-frame" title={project.name} sandbox="allow-scripts" srcDoc={project.code} />;
}
