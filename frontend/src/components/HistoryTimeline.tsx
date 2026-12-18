import {useMemo,useState} from 'react';
import type {HistoryItem} from '../lib/api-client';
import {HISTORY_PAGE_SIZE,splitRecent,toHistoryEntries} from '../lib/view-model';

/** 처리 이력 타임라인: 최신이 위, 기본 5건, 항목을 누르면 원래 이름·등급 등 상세를 펼친다. */
export default function HistoryTimeline({items}:{items:HistoryItem[]}){
  const [showAll,setShowAll]=useState(false);
  const [open,setOpen]=useState<string|null>(null);
  const entries=useMemo(()=>toHistoryEntries(items),[items]);
  const {visible,hiddenCount}=splitRecent(entries,showAll);
  return <section className="card" aria-labelledby="history-title">
    <div className="card-head">
      <h2 id="history-title" className="section-title">처리 이력</h2>
      <p className="section-desc">누가 언제 무엇을 했는지 최신 순서로 보여 줍니다. 항목을 누르면 상세가 펼쳐집니다.</p>
    </div>
    {entries.length===0?<p>처리 이력이 없습니다.</p>:<ul className="timeline">
      {visible.map(e=>{
        const isOpen=open===e.key;
        return <li key={e.key} className={`tl-${e.tone}`}>
          <span className="tl-icon" aria-hidden="true">{e.icon}</span>
          <div>
            <button type="button" className="tl-toggle" aria-expanded={isOpen} onClick={()=>setOpen(isOpen?null:e.key)}>
              <span className="tl-name">{e.label}</span><span className="tl-meta">{e.actor}</span><span className="tl-meta">{e.when}</span>
            </button>
            {isOpen&&<dl className="kv tl-detail">
              <dt>원래 이름</dt><dd><code className="history-raw">{e.raw.action}</code></dd>
              <dt>등급</dt><dd>{e.raw.severity}</dd>
              <dt>대상</dt><dd>{e.raw.entity}</dd>
              {e.raw.details&&<><dt>상세 값</dt><dd>{e.raw.details}</dd></>}
            </dl>}
          </div>
        </li>;
      })}
    </ul>}
    {hiddenCount>0&&<button type="button" className="btn-outline" onClick={()=>setShowAll(true)}>이전 이력 더 보기 ({hiddenCount}건)</button>}
    {showAll&&entries.length>HISTORY_PAGE_SIZE&&<button type="button" className="btn-outline" onClick={()=>setShowAll(false)}>최근 {HISTORY_PAGE_SIZE}건만 보기</button>}
  </section>;
}
