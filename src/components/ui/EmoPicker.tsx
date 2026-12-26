'use client';
// 이모티콘 선택 버튼 — 누르면 팝업에서 이모티콘을 고른다.
// 관리자는 팝업의 ⚙에서 이모티콘 묶음을 만들고 이미지를 등록·삭제한다.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/lib/auth';
import { putBlob, useBlobUrl } from '@/lib/blobStore';
import { EmoPack, emoToken, newEmoId, useEmoticons } from '@/lib/emoStore';
import { Modal, useConfirmDelete } from '@/components/ui/Modal';
import { KStep } from '@/components/ui/Kit';
import { useToast } from '@/components/ui/Toast';

const MAX_BYTES = 3 * 1024 * 1024;   // 이모티콘 한 장의 용량 한도

function Thumb({ refId }: { refId?: string }) {
  const url = useBlobUrl(refId);
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt="" draggable={false} /> : null;
}

/* ---------- 관리창 (관리자 전용) ---------- */
function EmoManager({ packs, save, onClose }: {
  packs: EmoPack[]; save: (n: EmoPack[]) => void; onClose: () => void;
}) {
  const toast = useToast();
  const del = useConfirmDelete();   // 삭제는 언제나 경고를 거친다
  const [name, setName] = useState('');
  const patchPack = (id: string, p: Partial<EmoPack>) =>
    save(packs.map(x => (x.id === id ? { ...x, ...p } : x)));

  const addPack = () => {
    const n = name.trim();
    if (!n) { toast('묶음 이름을 입력해 주세요'); return; }
    save([...packs, { id: newEmoId(), name: n, items: [] }]);
    setName('');
  };

  const addFiles = async (pack: EmoPack, list: FileList | null) => {
    const files = Array.from(list ?? []);   // 라이브 목록이라 await 전에 바로 복사한다
    if (!files.length) return;
    const items = [...pack.items];
    let skipped = 0;
    for (const f of files) {
      if (f.size > MAX_BYTES) { skipped++; continue; }
      items.push({ id: newEmoId(), img: await putBlob(f) });
    }
    patchPack(pack.id, { items });
    const ok = files.length - skipped;
    if (ok) toast(`이모티콘 ${ok}개가 등록되었습니다`);
    if (skipped) toast(`용량이 3MB를 넘는 ${skipped}장은 제외했어요`);
  };

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {packs.length === 0 && <p className="hint">아직 묶음이 없습니다 — 아래에서 이름을 적고 만들어 주세요</p>}
      {packs.map(p => (
        <div key={p.id} className="emo-mng-pack">
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input className="k-input" defaultValue={p.name} style={{ flex: 1, minWidth: 120 }}
              onBlur={e => { const v = e.target.value.trim(); if (v && v !== p.name) patchPack(p.id, { name: v }); }} />
            <span className="cp-lb">크기</span>
            <KStep value={p.size ?? 96} min={40} max={200} step={8} suffix="px"
              onChange={v => patchPack(p.id, { size: v })} />
            <button className="btn btn-ghost" style={{ height: 24, padding: '0 11px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center' }}
              onClick={() => del.ask(`「${p.name}」 묶음을 지울까요?`,
                () => save(packs.filter(x => x.id !== p.id)),
                '안의 이모티콘이 모두 사라지고, 이미 쓰인 댓글에는 「삭제된 이모티콘」으로 표시됩니다.')}>DELETE</button>
          </div>
          <div className="emo-mng-items">
            {p.items.map(it => (
              <div key={it.id} className="emo-mng-item">
                <Thumb refId={it.img} />
                <button className="emo-mng-x" aria-label="삭제"
                  onClick={() => del.ask('이 이모티콘을 지울까요?',
                    () => patchPack(p.id, { items: p.items.filter(x => x.id !== it.id) }),
                    '이미 쓰인 댓글에는 「삭제된 이모티콘」으로 표시됩니다.')}>✕</button>
              </div>
            ))}
            <label className="emo-mng-item emo-mng-add" data-tip="이미지 추가 (여러 장 선택 가능)">
              ＋
              <input type="file" accept="image/*" multiple style={{ display: 'none' }}
                onChange={e => { void addFiles(p, e.target.files); e.target.value = ''; }} />
            </label>
          </div>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8 }}>
        <input className="k-input" placeholder="새 묶음 이름" value={name} style={{ flex: 1, minWidth: 0 }}
          onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addPack(); }} />
        <button className="btn btn-dark" style={{ whiteSpace: 'nowrap' }} onClick={addPack}>＋ 묶음 만들기</button>
      </div>
      <p className="hint" style={{ margin: 0 }}>
        배경이 투명한 PNG·GIF·WebP를 권장합니다. 한 장에 3MB 이하, 가로세로 200~400px 정도가 가볍고 선명해요.
        묶음의 첫 번째 이모티콘이 선택창 탭 그림이 됩니다
      </p>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-ghost" onClick={onClose}>CLOSE</button>
      </div>
      {del.element}
    </div>
  );
}

/* ---------- 선택 버튼 + 팝업 ---------- */
type Place = { left: number; width: number; top?: number; bottom?: number; maxH: number };

export function EmoPicker({ onPick }: { onPick: (token: string) => void }) {
  const { isAdmin } = useAuth();
  const { packs, save } = useEmoticons();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [mng, setMng] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  // 버튼 위치를 재서 팝업을 띄운다 — 화면 위쪽이 넉넉하면 위로, 아니면 아래로
  const toggle = () => {
    if (open) { setOpen(false); return; }
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.min(340, window.innerWidth - 16);
    const left = Math.min(Math.max(8, r.right - width), window.innerWidth - width - 8);
    const above = r.top > window.innerHeight - r.bottom;
    const room = (above ? r.top : window.innerHeight - r.bottom) - 16;
    setPlace(above
      ? { left, width, bottom: window.innerHeight - r.top + 8, maxH: Math.min(360, room) }
      : { left, width, top: r.bottom + 8, maxH: Math.min(360, room) });
    setOpen(true);
  };

  // 바깥을 누르거나 Esc, 화면이 움직이면 닫는다 (팝업 안의 스크롤은 제외)
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      setOpen(false);
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const close = () => setOpen(false);
    const scroll = (e: Event) => {
      if (e.target instanceof Node && popRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', scroll, true);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', scroll, true);
    };
  }, [open]);

  const cur = packs[Math.min(tab, Math.max(0, packs.length - 1))];
  const openManager = () => { setOpen(false); setMng(true); };

  return (
    <>
      <button ref={btnRef} type="button" className="icobtn" aria-label="이모티콘" data-tip="이모티콘" onClick={toggle}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 14c.9 1.3 2 2 3.5 2s2.6-.7 3.5-2" />
          <path d="M9 9.5h.01M15 9.5h.01" />
        </svg>
      </button>

      {open && place && createPortal(
        <div ref={popRef} className="emo-pop"
          style={{ left: place.left, width: place.width, top: place.top, bottom: place.bottom, maxHeight: place.maxH }}>
          {packs.length === 0 ? (
            <div className="emo-empty">
              등록된 이모티콘이 없습니다
              {isAdmin && (
                <div style={{ marginTop: 10 }}>
                  <button className="btn btn-dark" onClick={openManager}>＋ 이모티콘 등록</button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="emo-tabs">
                {packs.map((p, i) => (
                  <button key={p.id} type="button" className={`emo-tab ${i === tab ? 'on' : ''}`} data-tip={p.name}
                    onClick={() => setTab(i)}>
                    {p.items[0] ? <Thumb refId={p.items[0].img} /> : <span>{p.name.slice(0, 1)}</span>}
                  </button>
                ))}
                {isAdmin && (
                  <button type="button" className="emo-tab emo-gear" data-tip="이모티콘 관리" onClick={openManager}>⚙</button>
                )}
              </div>
              <div className="emo-grid">
                {cur && cur.items.length > 0
                  ? cur.items.map(it => (
                    <button key={it.id} type="button" className="emo-cell"
                      onClick={() => { onPick(emoToken(it.id)); setOpen(false); }}>
                      <Thumb refId={it.img} />
                    </button>
                  ))
                  : <div className="emo-empty" style={{ gridColumn: '1 / -1' }}>이 묶음에는 이모티콘이 없습니다</div>}
              </div>
            </>
          )}
        </div>,
        document.body,
      )}

      {isAdmin && (
        <div onClick={e => e.stopPropagation()}>
          <Modal open={mng} onClose={() => setMng(false)} title="이모티콘 관리"
            desc="묶음을 만들고 이미지를 올리면 모든 방문자가 댓글에서 쓸 수 있습니다">
            {mng && <EmoManager packs={packs} save={save} onClose={() => setMng(false)} />}
          </Modal>
        </div>
      )}
    </>
  );
}
