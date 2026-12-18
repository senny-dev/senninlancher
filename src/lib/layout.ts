import type { WidgetId, WidgetSize } from '../types';

export const SUB_ROW = 56;
export const GAP = 12;
export const MIN_W = 2;
export const MIN_H = 2;
export const TILE_H = 104;
export const ROW_GAP = 12;
export const APP_SIZE = { w: 1, h: 2 };
const MAX_PAGES = 40;

export const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const colsFor = (w: number) => (w >= 600 ? 6 : 4);
export const widgetCellsFor = (w: number) => (w >= 840 ? 6 : w >= 600 ? 4 : 2);

export interface Item {
  key: string;
  kind: 'w' | 'a';
  id: string;
  w: number;
  h: number;
}

export interface Placed extends Item {
  col: number;
  row: number;
}

/** 保存された配置（どのページの、どのマスにあるか） */
export interface HomePos {
  p: number;
  c: number;
  r: number;
}

export type Occ = boolean[][];

export const makeOcc = (cols: number, rows: number): Occ => Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));

export function fits(occ: Occ, cols: number, rows: number, c: number, r: number, w: number, h: number): boolean {
  if (c < 0 || r < 0 || c + w > cols || r + h > rows) return false;
  for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (occ[y][x]) return false;
  return true;
}

export function mark(occ: Occ, c: number, r: number, w: number, h: number, v = true) {
  for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) occ[y][x] = v;
}

/** 指定ページの占有状況（skip は移動中の項目を除外するため） */
export function occupancyOf(list: Placed[], cols: number, rows: number, skip?: string): Occ {
  const occ = makeOcc(cols, rows);
  for (const p of list) if (p.key !== skip) mark(occ, p.col, p.row, p.w, p.h);
  return occ;
}

/** 指定範囲に重なっている項目を1つ返す */
export function overlapping(list: Placed[], c: number, r: number, w: number, h: number, skip?: string): Placed | undefined {
  return list.find(p => p.key !== skip && p.col < c + w && c < p.col + p.w && p.row < r + h && r < p.row + p.h);
}

export function findSpot(occ: Occ, cols: number, rows: number, w: number, h: number) {
  for (let r = 0; r <= rows - h; r++) {
    for (let c = 0; c <= cols - w; c++) {
      if (fits(occ, cols, rows, c, r, w, h)) return { col: c, row: r };
    }
  }
  return null;
}

/**
 * 項目をページに配置する。
 * 1. 保存された座標（pos）がある項目は、その場所に置く（空いていれば）
 * 2. 残りの項目は、ページの空いている場所に順番に詰める
 */
export function packItems(items: Item[], cols: number, rows: number, pos: Record<string, HomePos> = {}): Placed[][] {
  const pages: Placed[][] = [[]];
  const occs: Occ[] = [makeOcc(cols, rows)];
  const ensure = (p: number) => {
    while (pages.length <= p) {
      pages.push([]);
      occs.push(makeOcc(cols, rows));
    }
  };
  const sized = (item: Item) => {
    const minW = item.kind === 'a' ? 1 : MIN_W;
    const minH = item.kind === 'a' ? 1 : MIN_H;
    return { w: clampN(item.w, minW, cols), h: clampN(item.h, Math.min(minH, rows), rows) };
  };

  const flow: Item[] = [];
  for (const item of items) {
    const at = pos[item.key];
    const { w, h } = sized(item);
    if (at && Number.isInteger(at.p) && at.p >= 0 && at.p < MAX_PAGES) {
      ensure(at.p);
      if (fits(occs[at.p], cols, rows, at.c, at.r, w, h)) {
        mark(occs[at.p], at.c, at.r, w, h);
        pages[at.p].push({ ...item, w, h, col: at.c, row: at.r });
        continue;
      }
    }
    flow.push(item);
  }

  for (const item of flow) {
    const { w, h } = sized(item);
    let placed = false;
    for (let p = 0; p < pages.length && !placed; p++) {
      const spot = findSpot(occs[p], cols, rows, w, h);
      if (spot) {
        mark(occs[p], spot.col, spot.row, w, h);
        pages[p].push({ ...item, w, h, col: spot.col, row: spot.row });
        placed = true;
      }
    }
    if (!placed && pages.length < MAX_PAGES) {
      ensure(pages.length);
      const spot = findSpot(occs[pages.length - 1], cols, rows, w, h) ?? { col: 0, row: 0 };
      const p = pages.length - 1;
      mark(occs[p], spot.col, spot.row, w, h);
      pages[p].push({ ...item, w, h, col: spot.col, row: spot.row });
    }
  }

  while (pages.length > 1 && pages[pages.length - 1].length === 0) pages.pop();
  return pages;
}

export const widgetKey = (id: WidgetId) => `w:${id}`;
export const appKey = (id: string) => `a:${id}`;
export type { WidgetSize };
