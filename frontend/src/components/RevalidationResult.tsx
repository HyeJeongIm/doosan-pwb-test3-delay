import StatTiles from './StatTiles';
import {getStepTag} from '../lib/utils';
import {revalidationTiles} from '../lib/view-model';

/** 재검증 결과: 빨간 배너와 숫자 타일. 값은 모두 API 응답에서 가져온다. */
export default function RevalidationResult({revalidation}:{revalidation:Record<string,any>}){
  return <section className="card" aria-labelledby="reval-title">
    <div className="card-head">
      <span className="step-tag">{getStepTag([5])}</span>
      <h2 id="reval-title" className="section-title">재검증 결과</h2>
      <p className="section-desc">승인 뒤 가용시간 버전이 바뀌어 다시 검증한 결과입니다.</p>
    </div>
    <div className="banner banner-danger" role="status"><span aria-hidden="true">✕</span>재검증 실패 · 검증 상태 {revalidation.status} · 가용시간 버전 {revalidation.approved_availability_version} ≠ {revalidation.latest_availability_version}</div>
    <StatTiles tiles={revalidationTiles(revalidation)} label="재검증 수치"/>
    <p>계획 변경 없음 · 작업/품질 안내 생성 금지</p>
  </section>;
}
