'use client';
// 댓글 글자 안의 :emo-아이디: 를 이모티콘 이미지로 바꿔서 보여준다. 이모티콘이 없는 글은 그대로 글자만.
import React from 'react';
import { useBlobUrl } from '@/lib/blobStore';
import { EmoPack, hasEmo, useEmoticons } from '@/lib/emoStore';

function EmoImg({ id, packs, loaded }: { id: string; packs: EmoPack[]; loaded: boolean }) {
  let found: { img: string; size: number } | null = null;
  for (const p of packs) {
    const e = p.items.find(x => x.id === id);
    if (e) { found = { img: e.img, size: p.size ?? 96 }; break; }
  }
  const url = useBlobUrl(found?.img);
  if (!found) {
    // 설정을 읽기 전에는 자리만, 읽은 뒤에도 없으면 지워진 이모티콘
    return loaded ? <span className="emo-gone">(삭제된 이모티콘)</span> : <span className="emo-img emo-ph" style={{ width: 48, height: 48 }} />;
  }
  if (!url) return <span className="emo-img emo-ph" style={{ width: found.size, height: found.size }} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="emo-img" src={url} alt="이모티콘" draggable={false} style={{ height: found.size }} />;
}

function EmoParts({ text }: { text: string }) {
  const { packs, loaded } = useEmoticons();
  const parts = text.split(/(:emo-[a-z0-9]+:)/g);
  return (
    <>
      {parts.map((p, i) => {
        const m = /^:emo-([a-z0-9]+):$/.exec(p);
        return m
          ? <EmoImg key={i} id={m[1]} packs={packs} loaded={loaded} />
          : <React.Fragment key={i}>{p}</React.Fragment>;
      })}
    </>
  );
}

export function EmoText({ text }: { text: string }) {
  if (!hasEmo(text)) return <>{text}</>;   // 이모티콘이 없는 댓글은 아무것도 더하지 않는다
  return <EmoParts text={text} />;
}
