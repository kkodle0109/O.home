'use client';
// 이모티콘 저장소 — 관리자가 만든 이모티콘 묶음(팩)을 사이트 설정에 보관하고, 모든 방문자가 읽는다.
// 댓글에는 :emo-아이디: 형태의 글자로 들어가고, 화면에 그릴 때 이미지로 바뀐다.
import { useCallback, useEffect, useState } from 'react';
import { getRawSetting, setSetting } from '@/lib/settingStore';

export interface Emo { id: string; img: string }                       // img = 저장된 파일 id
export interface EmoPack { id: string; name: string; size?: number; items: Emo[] }

const KEY = 'ohome.emoticons.v1';
const EMPTY: EmoPack[] = [];
let cache: EmoPack[] | null = null;
const subs = new Set<() => void>();

function read(): EmoPack[] {
  if (cache) return cache;
  try {
    const raw = getRawSetting(KEY);
    if (!raw) return EMPTY;        // 아직 없음 — 캐시하지 않는다 (설정을 읽기 전일 수 있다)
    const parsed = JSON.parse(raw);
    cache = Array.isArray(parsed) ? (parsed as EmoPack[]) : EMPTY;
    return cache;
  } catch { return EMPTY; }
}

/** 이모티콘 묶음 목록 + 저장 (저장은 관리자만 호출한다) */
export function useEmoticons() {
  const [packs, setPacks] = useState<EmoPack[]>(() => cache ?? EMPTY);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const sync = () => { setPacks(read()); setLoaded(true); };
    sync();
    subs.add(sync);
    return () => { subs.delete(sync); };
  }, []);
  const save = useCallback((next: EmoPack[]) => {
    cache = next;
    try { setSetting(KEY, next); } catch { /* 저장 실패는 무시 */ }
    subs.forEach(f => f());        // 열려 있는 모든 선택창·댓글이 바로 새 목록을 본다
  }, []);
  return { packs, loaded, save };
}

/** 댓글에 들어가는 글자 — 이모티콘 하나 */
export const emoToken = (id: string) => `:emo-${id}:`;
export const hasEmo = (text: string) => /:emo-[a-z0-9]+:/.test(text);
/** 알림·미리보기처럼 이미지를 못 그리는 곳에서 쓰는 글자 */
export const emoPlain = (text: string) => text.replace(/:emo-[a-z0-9]+:/g, '(이모티콘)');
export const newEmoId = () => Math.random().toString(36).slice(2, 7) + Date.now().toString(36);
