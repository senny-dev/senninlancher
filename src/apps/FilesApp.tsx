import { useEffect, useRef, useState, type DragEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Button, Icon, IconButton } from '../components/Controls';
import { putBlob, deleteBlob } from '../lib/blobs';
import { KIND_ICON, KIND_LABEL, childFolders, crumbsOf, fileBlob, formatSize, kindOfFile, viewerFor } from '../lib/files';
import { todayLabel, uid } from '../lib/format';
import { DUR } from '../lib/motion';
import type { AppFile, AppState, FileKind } from '../types';

type Dispatch = ReturnType<typeof useAppState>['dispatch'];
type Notify = (m: string) => void;

export async function uploadFiles(list: FileList | File[], dir: string, dispatch: Dispatch, notify: Notify) {
  const arr = Array.from(list);
  let ok = 0;
  for (const f of arr) {
    try {
      const id = uid('f');
      const kind = kindOfFile(f.name, f.type);
      const isText = kind === 'text' || kind === 'code' || kind === 'html';
      let content: string | undefined;
      let blobId: string | undefined;
      if (isText && f.size <= 512 * 1024) content = await f.text();
      else {
        await putBlob(id, f);
        blobId = id;
      }
      const file: AppFile = { id, name: f.name, kind, mime: f.type || 'application/octet-stream', size: f.size, dir, updated: todayLabel(), content, blobId };
      dispatch({ type: 'saveFile', file });
      ok++;
    } catch {
      notify(`「${f.name}」を追加できませんでした`);
    }
  }
  if (ok) notify(`${ok}件のファイルを追加しました`);
}

async function downloadFile(f: AppFile, notify: Notify) {
  const b = await fileBlob(f);
  if (!b) return notify('ファイルを読み込めませんでした');
  const url = URL.createObjectURL(b);
  const a = document.createElement('a');
  a.href = url;
  a.download = f.name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  notify('ダウンロードを開始しました');
}

function deleteFolderWithBlobs(path: string, state: AppState, dispatch: Dispatch) {
  state.files
    .filter(f => f.dir === path || f.dir.startsWith(path + '/'))
    .forEach(f => {
      if (f.blobId) deleteBlob(f.blobId).catch(() => {});
    });
  dispatch({ type: 'deleteFolder', path });
}

function InputSheet({ title, label, initial, submit, onSubmit }: { title: string; label: string; initial: string; submit: string; onSubmit: (v: string) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <form
      className="form"
      noValidate
      onSubmit={e => {
        e.preventDefault();
        if (value.trim()) onSubmit(value.trim());
      }}
    >
      <h3 className="st">{title}</h3>
      <input className="field" value={value} autoFocus aria-label={label} onChange={e => setValue(e.target.value)} />
      <div className="row end">
        <Button type="submit">{submit}</Button>
      </div>
    </form>
  );
}

function MoveSheet({ file }: { file: AppFile }) {
  const { state, dispatch } = useAppState();
  const { closeSheet } = useUi();
  const dirs = ['/', ...state.folders];
  return (
    <>
      <h3 className="st">移動先を選択</h3>
      <div className="option-list">
        {dirs.map(d => (
          <button
            key={d}
            type="button"
            className={`option ${d === file.dir ? 'on' : ''}`}
            onClick={() => {
              dispatch({ type: 'saveFile', file: { ...file, dir: d, updated: todayLabel() } });
              closeSheet();
            }}
          >
            <Icon name={d === file.dir ? 'radio_button_checked' : 'radio_button_unchecked'} />
            {d === '/' ? 'ホーム（/）' : d}
          </button>
        ))}
      </div>
    </>
  );
}

type Target = { type: 'file'; id: string } | { type: 'folder'; path: string };

function EntrySheet({ target, onOpenFolder }: { target: Target; onOpenFolder: (p: string) => void }) {
  const { state, dispatch } = useAppState();
  const { openSheet, closeSheet, notify, confirm, openApp } = useUi();
  if (target.type === 'folder') {
    const path = target.path;
    const name = path.split('/').pop() ?? path;
    return (
      <>
        <div className="sheet-head">
          <span className="file-icon">
            <Icon name="folder" />
          </span>
          <div className="file-text">
            <b>{name}</b>
            <small>フォルダ</small>
          </div>
        </div>
        <motion.button type="button" className="sheet-item" whileTap={{ scale: 0.98 }} onClick={() => { closeSheet(); onOpenFolder(path); }}>
          <Icon name="folder_open" />
          開く
        </motion.button>
        <motion.button
          type="button"
          className="sheet-item danger"
          whileTap={{ scale: 0.98 }}
          onClick={async () => {
            const ok = await confirm({ title: 'フォルダを削除', message: `「${name}」と中のファイルをすべて削除します。`, confirmLabel: '削除', danger: true });
            if (!ok) return;
            closeSheet();
            deleteFolderWithBlobs(path, state, dispatch);
            notify('フォルダを削除しました');
          }}
        >
          <Icon name="delete" />
          削除
        </motion.button>
      </>
    );
  }
  const file = state.files.find(f => f.id === target.id);
  if (!file) return null;
  return (
    <>
      <div className="sheet-head">
        <span className="file-icon">
          <Icon name={KIND_ICON[file.kind]} />
        </span>
        <div className="file-text">
          <b>{file.name}</b>
          <small>{KIND_LABEL[file.kind]} · {formatSize(file.size)}</small>
        </div>
      </div>
      <motion.button
        type="button"
        className="sheet-item"
        whileTap={{ scale: 0.98 }}
        onClick={() => {
          closeSheet();
          const app = viewerFor(file.kind);
          if (app) openApp(app, undefined, file.id);
          else notify('このファイルは表示できません');
        }}
      >
        <Icon name="open_in_new" />
        開く
      </motion.button>
      <motion.button
        type="button"
        className="sheet-item"
        whileTap={{ scale: 0.98 }}
        onClick={() => openSheet(<InputSheet title="名前を変更" label="ファイル名" initial={file.name} submit="変更" onSubmit={name => { dispatch({ type: 'saveFile', file: { ...file, name, updated: todayLabel() } }); closeSheet(); }} />)}
      >
        <Icon name="edit" />
        名前を変更
      </motion.button>
      <motion.button type="button" className="sheet-item" whileTap={{ scale: 0.98 }} onClick={() => openSheet(<MoveSheet file={file} />)}>
        <Icon name="drive_file_move" />
        移動
      </motion.button>
      <motion.button type="button" className="sheet-item" whileTap={{ scale: 0.98 }} onClick={() => { closeSheet(); downloadFile(file, notify); }}>
        <Icon name="download" />
        ダウンロード
      </motion.button>
      <motion.button
        type="button"
        className="sheet-item danger"
        whileTap={{ scale: 0.98 }}
        onClick={async () => {
          const ok = await confirm({ title: 'ファイルを削除', message: `「${file.name}」を削除します。`, confirmLabel: '削除', danger: true });
          if (!ok) return;
          closeSheet();
          if (file.blobId) deleteBlob(file.blobId).catch(() => {});
          dispatch({ type: 'deleteFile', id: file.id });
          notify('ファイルを削除しました');
        }}
      >
        <Icon name="delete" />
        削除
      </motion.button>
    </>
  );
}

function Thumb({ file }: { file: AppFile }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    let u: string | null = null;
    fileBlob(file).then(b => {
      if (b && alive) {
        u = URL.createObjectURL(b);
        setUrl(u);
      }
    });
    return () => {
      alive = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [file.id, file.blobId, file.updated]);
  return url ? <img src={url} alt="" /> : <Icon name={KIND_ICON[file.kind]} size={36} />;
}

const SORT_LABEL = { name: '名前順', date: '新しい順', size: 'サイズ順' } as const;

export function FilesApp() {
  const { state, dispatch } = useAppState();
  const { openApp, openSheet, closeSheet, notify } = useUi();
  const [dir, setDir] = useState('/');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [sort, setSort] = useState<'name' | 'date' | 'size'>('name');
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const q = query.trim().toLowerCase();

  let files = q ? state.files.filter(f => f.name.toLowerCase().includes(q)) : state.files.filter(f => f.dir === dir);
  if (sort === 'name') files = [...files].sort((a, b) => a.name.localeCompare(b.name, 'ja'));
  else if (sort === 'size') files = [...files].sort((a, b) => b.size - a.size);
  else files = [...files].reverse();
  const folders = q ? [] : childFolders(state.folders, dir);
  const total = state.files.reduce((n, f) => n + f.size, 0);

  const openFile = (f: AppFile) => {
    const app = viewerFor(f.kind);
    if (!app) return openSheet(<EntrySheet target={{ type: 'file', id: f.id }} onOpenFolder={setDir} />);
    openApp(app, undefined, f.id);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files, dir, dispatch, notify);
  };

  const newFolder = () =>
    openSheet(
      <InputSheet
        title="新しいフォルダ"
        label="フォルダ名"
        initial=""
        submit="作成"
        onSubmit={name => {
          dispatch({ type: 'addFolder', path: `${dir === '/' ? '' : dir}/${name}` });
          closeSheet();
        }}
      />,
    );

  const newText = () => {
    const file: AppFile = { id: uid('f'), name: '無題.txt', kind: 'text', mime: 'text/plain', size: 0, dir, updated: todayLabel(), content: '' };
    dispatch({ type: 'saveFile', file });
    openApp('studio', undefined, file.id);
  };

  return (
    <div
      className={`files ${dragging ? 'dragging' : ''}`}
      onDragOver={e => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={e => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <div className="files-bar">
        <div className="crumbs" aria-label="現在の場所">
          {crumbsOf(dir).map((c, i, arr) => (
            <button key={c.path} type="button" className={`crumb ${i === arr.length - 1 ? 'on' : ''}`} onClick={() => setDir(c.path)}>
              {c.label}
            </button>
          ))}
        </div>
        <label className="search">
          <Icon name="search" />
          <input type="search" value={query} placeholder="ファイルを検索" aria-label="ファイルを検索" onChange={e => setQuery(e.target.value)} />
        </label>
        <div className="row files-tools">
          <Button icon="upload" onClick={() => input.current?.click()}>アップロード</Button>
          <IconButton icon="create_new_folder" label="新しいフォルダ" onClick={newFolder} />
          <IconButton icon="note_add" label="新しいテキスト" onClick={newText} />
          <span className="grow" />
          <IconButton icon={view === 'list' ? 'grid_view' : 'view_list'} label="表示を切り替え" onClick={() => setView(v => (v === 'list' ? 'grid' : 'list'))} />
          <button type="button" className="chip" onClick={() => setSort(s => (s === 'name' ? 'date' : s === 'date' ? 'size' : 'name'))}>
            {SORT_LABEL[sort]}
          </button>
        </div>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          onChange={e => {
            if (e.target.files) uploadFiles(e.target.files, dir, dispatch, notify);
            e.target.value = '';
          }}
        />
      </div>

      {dragging && (
        <div className="drop-hint">
          <Icon name="upload_file" />
          ここにドロップしてアップロード
        </div>
      )}

      <div className={`file-area ${view}`}>
        {folders.map(path => (
          <Entry key={path} label={path.split('/').pop() ?? path} sub="フォルダ" icon="folder" view={view} onOpen={() => setDir(path)} onMenu={() => openSheet(<EntrySheet target={{ type: 'folder', path }} onOpenFolder={setDir} />)} />
        ))}
        {files.map(f => (
          <Entry
            key={f.id}
            label={f.name}
            sub={`${KIND_LABEL[f.kind]} · ${formatSize(f.size)}`}
            icon={KIND_ICON[f.kind]}
            view={view}
            thumb={view === 'grid' && f.kind === 'image' ? <Thumb file={f} /> : undefined}
            onOpen={() => openFile(f)}
            onMenu={() => openSheet(<EntrySheet target={{ type: 'file', id: f.id }} onOpenFolder={setDir} />)}
          />
        ))}
        {folders.length === 0 && files.length === 0 && (
          <p className="empty">{q ? '一致するファイルはありません' : 'ファイルはありません。アップロードするか、ここにドロップしてください'}</p>
        )}
      </div>

      <div className="files-foot">
        {files.length + folders.length} 件 · 合計 {formatSize(total)}
      </div>
    </div>
  );
}

interface EntryProps {
  label: string;
  sub: string;
  icon: string;
  view: 'list' | 'grid';
  thumb?: React.ReactNode;
  onOpen: () => void;
  onMenu: () => void;
}

function Entry({ label, sub, icon, view, thumb, onOpen, onMenu }: EntryProps) {
  const timer = useRef(0);
  const held = useRef(false);
  const clear = () => window.clearTimeout(timer.current);
  const down = (_: ReactPointerEvent<HTMLButtonElement>) => {
    held.current = false;
    timer.current = window.setTimeout(() => {
      held.current = true;
      onMenu();
    }, 450);
  };
  return (
    <motion.button
      type="button"
      layout
      transition={{ duration: DUR.short }}
      className={`entry ${view}`}
      onPointerDown={down}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onClick={() => {
        if (held.current) {
          held.current = false;
          return;
        }
        onOpen();
      }}
      onContextMenu={e => {
        e.preventDefault();
        clear();
        onMenu();
      }}
    >
      <span className="entry-icon">{thumb ?? <Icon name={icon} size={view === 'grid' ? 36 : 24} />}</span>
      <span className="entry-text">
        <b>{label}</b>
        <small>{sub}</small>
      </span>
      {view === 'list' && (
        <span
          role="button"
          tabIndex={0}
          className="entry-more"
          aria-label="メニュー"
          onClick={e => {
            e.stopPropagation();
            onMenu();
          }}
        >
          <Icon name="more_vert" />
        </span>
      )}
    </motion.button>
  );
}

export type { FileKind };
