'use client';
// 이모티콘 확인용 페이지 — 등록·선택·표시가 되는지 먼저 확인한다 (댓글창에 연결하기 전)
import { useState } from 'react';
import { EmoPicker } from '@/components/ui/EmoPicker';
import { EmoText } from '@/components/ui/EmoText';
import { PageTitle } from '@/components/ui/PageText';

export default function EmoTestPage() {
  const [text, setText] = useState('');
  return (
    <section className="page">
      <div className="page-head"><PageTitle>EMOTICON</PageTitle></div>
      <div className="panel" style={{ padding: 20, maxWidth: 560, margin: '0 auto', display: 'grid', gap: 12 }}>
        <textarea className="k-textarea" placeholder="글을 쓰고 😊 버튼으로 이모티콘을 넣어 보세요"
          value={text} onChange={e => setText(e.target.value)} />
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <EmoPicker onPick={t => setText(v => v + t)} />
        </div>
        <div className="panel" style={{ padding: 14 }}>
          <b style={{ fontSize: 12, color: 'var(--faint)' }}>미리보기</b>
          <p style={{ whiteSpace: 'pre-line', marginTop: 6 }}><EmoText text={text} /></p>
        </div>
      </div>
    </section>
  );
}
