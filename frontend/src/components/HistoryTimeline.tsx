import {useMemo,useState} from 'react';
import type {HistoryItem} from '../lib/api-client';
import type {HistoryEntry} from '../lib/view-model';
import {groupByRun,toHistoryEntries} from '../lib/view-model';

/** 처리 이력 타임라인: 이번 실행(가장 최근 분석 실행부터)을 기본 표시하고, 이전 실행은 접어 둔다. 실행 안에서는 최신이 위. */
export default function HistoryTimeline({items}:{items:HistoryItem[]}){
  const [showPrev,setShowPrev]=useState(false);
  const [open,setOpen]=useState<string|null>(null);
  const entries=useMemo(()=>toHistoryEntries(items),[items]);
  const {current,previous}=useMemo(()=>groupByRun(entries),[entries]);
  const renderList=(list:HistoryEntry[],cls:string)=><ul className={`timeline ${cls}`}>
    {list.map(e=>{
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
  </ul>;
  return <section className="card" aria-labelledby="history-title">
    <div className="card-head">
      <h2 id="history-title" className="section-title">처리 이력</h2>
      <p className="section-desc">이번 실행의 기록을 최신 순서로 보여 줍니다. 항목을 누르면 상세가 펼쳐집니다.</p>
    </div>
    {entries.length===0?<p>처리 이력이 없습니다.</p>:<>
      <div className="run-group">
        <h3 className="run-title">이번 실행</h3>
        {renderList(current,'timeline-current')}
      </div>
      {previous.length>0&&<div className="run-previous">
        <button type="button" className="btn-outline run-toggle" aria-expanded={showPrev} onClick={()=>setShowPrev(v=>!v)}>{showPrev?'이전 실행 숨기기':'이전 실행 보기'}</button>
        {showPrev&&renderList(previous,'timeline-previous')}
      </div>}
    </>}
  </section>;
}
