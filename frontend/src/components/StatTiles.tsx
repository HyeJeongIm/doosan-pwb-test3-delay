import type {Tile} from '../lib/view-model';

/** 큰 숫자 타일 묶음(값 28px 굵게, 이름 12px). 이름은 dt, 값은 dd로 읽힌다. */
export default function StatTiles({tiles,label}:{tiles:Tile[];label?:string}){
  return <dl className="stat-tiles" aria-label={label}>
    {tiles.map(t=><div className="stat-tile" key={t.name}>
      <dt className="stat-name">{t.name}</dt>
      <dd className="stat-value">{t.value}{t.unit&&<span className="stat-unit">{t.unit}</span>}</dd>
    </div>)}
  </dl>;
}
