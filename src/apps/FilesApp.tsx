import { useState } from 'react';
import { motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Button, Icon, IconButton } from '../components/Controls';
import { todayLabel, uid } from '../lib/format';
import type { AppFile } from '../types';

type Kind = AppFile['kind'];
const KIND_LABEL: Record<Kind, string> = { text: 'テキスト', code: 'コード', html: 'HTML' };
const EXT: Record<Kind, string> = { text: 'txt', code: 'js', html: 'html' };

export function FilesApp() {
  const { state, dispatch } = useAppState();
  const { confirm, notify } = useUi();
  const [filter, setFilter] = useState<'all' | Kind>('all');
  const [newKind, setNewKind] = useState<Kind>('text');
  const [openId, setOpenId] = useState<string | null>(null);
  const current = state.files.find(f => f.id === openId);
  const list = state.files.slice().reverse().filter(f => filter === 'all' || f.kind === filter);

  const create = () => {
    const file: AppFile = { id: uid('f'), name: `無題.${EXT[newKind]}`, kind: newKind, content: '', updated: todayLabel() };
    dispatch({ type: 'saveFile', file });
    setOpenId(file.id);
  };

  const update = (patch: Partial<AppFile>) => {
    if (!current) return;
    dispatch({ type: 'saveFile', file: { ...current, ...patch, updated: todayLabel() } });
  };

  const remove = async () => {
    if (!current) return;
    const ok = await confirm({ title: 'ファイルを削除', message: `「${current.name}」を削除します。`, confirmLabel: '削除', danger: true });
    if (!ok) return;
    dispatch({ type: 'deleteFile', id: current.id });
    setOpenId(null);
  };

  const download = () => {
    if (!current) return;
    const url = URL.createObjectURL(new Blob([current.content], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = current.name;
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    notify('ダウンロードを開始しました');
  };

  if (current) {
    return (
      <div className="files-editor">
        <div className="row">
          <IconButton icon="arrow_back" label="一覧に戻る" onClick={() => setOpenId(null)} />
          <span className="grow sub">{KIND_LABEL[current.kind]} · {current.updated}</span>
          <IconButton icon="download" label="ダウンロード" onClick={download} />
          <IconButton icon="delete" label="削除" onClick={remove} />
        </div>
        <input className="field" value={current.name} aria-label="ファイル名" onChange={e => update({ name: e.target.value })} />
        <textarea className="field area mono code-area" value={current.content} spellCheck={false} aria-label="内容" onChange={e => update({ content: e.target.value })} />
      </div>
    );
  }

  return (
    <div className="files">
      <div className="chips">
        {(['all', 'text', 'code', 'html'] as const).map(k => (
          <button key={k} type="button" className={`chip ${filter === k ? 'sel' : ''}`} onClick={() => setFilter(k)}>
            {k === 'all' ? 'すべて' : KIND_LABEL[k]}
          </button>
        ))}
      </div>
      <div className="row wrap">
        {(['text', 'code', 'html'] as const).map(k => (
          <button key={k} type="button" className={`chip ${newKind === k ? 'sel' : ''}`} onClick={() => setNewKind(k)}>
            {KIND_LABEL[k]}
          </button>
        ))}
        <Button variant="tonal" icon="note_add" onClick={create}>新規作成</Button>
      </div>
      <div className="file-list">
        {list.length === 0 && <p className="empty">ファイルはありません</p>}
        {list.map(f => (
          <motion.button key={f.id} type="button" layout className="file-row" whileTap={{ scale: 0.98 }} onClick={() => setOpenId(f.id)}>
            <span className="file-icon">
              <Icon name={f.kind === 'html' ? 'html' : f.kind === 'code' ? 'code' : 'description'} />
            </span>
            <span className="file-text">
              <b>{f.name}</b>
              <small>{KIND_LABEL[f.kind]} · {f.updated}</small>
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
