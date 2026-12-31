import { ExternalLink, Search } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { toast, track, useStore, useView } from "../api";
import { Cloud, IconArt } from "../art";
import { Back, H2, md, Notice, ProgramCard, Row, Save, Screen, Sheet, status, Win } from "../ui";
import { Stars } from "./Careers";

const FILTERS = {
  field: { label: "분야", options: ["기술", "디자인", "음악"] },
  target: { label: "대상", options: ["중학생", "고등학생"] },
  cost: { label: "비용", options: ["무료", "5만 원 이하"] },
  mode: { label: "방식", options: ["온라인", "오프라인"] },
};
type Key = keyof typeof FILTERS;
const ENV_LABELS = ["혼자 / 함께", "개념 / 실습", "안내 / 자율", "다양하게 / 깊게"];

export function ProgramList() {
  const { programs, today, data } = useProgramData();
  const { careers, tests } = useStore().data!;
  const explore = tests[0]?.result.explore;
  const [params, setParams] = useSearchParams();
  const [sheet, setSheet] = useState<Key | "">("");
  const word = params.get("q") ?? "";
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const value = (k: Key) => params.get(k) ?? "";
  const canMatch = programs.some(p => p.match);
  const byMatch = canMatch && params.get("sort") !== "deadline";
  const list = programs.filter(p =>
    (!word || `${p.name} ${p.org} ${p.category}`.includes(word.trim()))
    && (!value("field") || p.field === value("field"))
    && (!value("target") || p.grades.some(g => g.startsWith(value("target")[0])))
    && (!value("cost") || (p.costWon !== null && p.costWon <= (value("cost") === "무료" ? 0 : 50000)))
    && (!value("mode") || p.online === (value("mode") === "온라인")))
    .sort((a, b) => Number(status(a, today) === "closed") - Number(status(b, today) === "closed")
      || (byMatch ? Number(b.grades.includes(data.grade)) - Number(a.grades.includes(data.grade)) || (b.match?.score ?? 0) - (a.match?.score ?? 0) : 0)
      || a.applyTo.localeCompare(b.applyTo));
  const filtering = [...params.keys()].some(k => k !== "sort");
  const fitting = programs.filter(p => status(p, today) === "open" && data.grade && p.grades.includes(data.grade)
    && p.careers.some(id => data.recommended.includes(id))).slice(0, 2);

  return (
    <Screen tab="/programs">
      <h1 className="title text-[42px]">직접 해볼 수 있는<br />경험을 찾아요</h1>
      <label className="card flex min-h-12 items-center gap-2 px-3">
        <Search size={18} aria-hidden="true" />
        <input type="search" value={word} onChange={e => set("q", e.target.value)} aria-label="프로그램 검색" placeholder="프로그램이나 기관 이름" className="min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none" />
      </label>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(FILTERS) as Key[]).map(k => <button key={k} type="button" aria-pressed={!!value(k)} onClick={() => setSheet(k)} className="chip">{value(k) || FILTERS[k].label} ▾</button>)}
      </div>

      {!filtering && fitting.length > 0 && (
        <>
          <H2>나에게 이어지는 경험</H2>
          {explore && <p className="card !bg-[#fff5bd] p-3 text-[13px]">이번에 해 볼 일: {explore.next}</p>}
          {fitting.map(p => <ProgramCard key={p.id} program={p} reason={`추천 진로 ‘${careers.find(c => p.careers.includes(c.id) && data.recommended.includes(c.id))!.name}’와 이어지는 활동이에요.`} />)}
        </>
      )}

      <H2 aside={canMatch ? undefined : "신청 마감이 가까운 순"}>{filtering ? "찾은" : "전체"} 프로그램 {list.length}개</H2>
      {canMatch && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" aria-pressed={byMatch} onClick={() => set("sort", "")} className="pick jua justify-center">나와 맞는 순</button>
            <button type="button" aria-pressed={!byMatch} onClick={() => set("sort", "deadline")} className="pick jua justify-center">마감 가까운 순</button>
          </div>
          {byMatch && <p className="text-xs leading-5">내 학년이 신청할 수 있는 것 가운데 테스트의 학습 환경 결과와 비슷한 것부터 보여요.</p>}
        </>
      )}
      {list.map(p => <ProgramCard key={p.id} program={p} reason={byMatch && p.match?.same.length ? `나와 맞는 방식: ${p.match.same.join(", ")}` : undefined} />)}
      {!list.length && (
        <Notice title="조건에 맞는 것이 없어요">
          <p className="text-sm">검색어나 조건을 줄여 보세요.</p>
          <button type="button" className="btn btn-yellow" onClick={() => setParams({}, { replace: true })}>조건 모두 지우기</button>
        </Notice>
      )}
      <p className="text-center text-xs opacity-75">{programs.some(p => p.url) ? "신청 전에 공식 페이지에서 다시 확인해 주세요" : "화면 속 기관, 금액, 날짜는 예시예요"}</p>

      {sheet && (
        <Sheet title={`${FILTERS[sheet].label} 고르기`} onClose={() => setSheet("")}>
          {["", ...FILTERS[sheet].options].map(o => <button key={o} type="button" aria-pressed={value(sheet) === o} className="pick" onClick={() => { set(sheet, o); setSheet(""); }}>{o || "전체"}</button>)}
        </Sheet>
      )}
    </Screen>
  );
}

function useProgramData() {
  const { programs, today, profile, tests } = useStore().data!;
  const result = tests[0]?.result;
  return { programs, today, data: { grade: profile.grade, recommended: result ? [...result.recommendations, ...result.surprise].map(r => r.id) : [] } };
}

export function ProgramDetail() {
  const { id } = useParams();
  const { programs, careers, today } = useStore().data!;
  const p = programs.find(x => x.id === id);
  useView("programs", p?.id);
  if (!p) return <Screen tab="/programs"><Back /><Notice title="없는 프로그램이에요"><Link to="/programs" className="btn btn-yellow">프로그램 목록으로</Link></Notice></Screen>;
  const state = status(p, today);
  const facts = [
    ["신청 기간", `${p.applyFrom ? md(p.applyFrom) : "시작일 확인 필요"} ~ ${md(p.applyTo)}`], ["활동 기간", p.activity], ["장소", p.place ?? (p.online ? "온라인" : `${p.country} (자세한 곳은 확인 필요)`)],
    ["대상", p.eligibility], ["비용", p.cost], ["언어", p.language],
  ];
  const linked = p.careers.map(i => careers.find(c => c.id === i)!).filter(Boolean);

  return (
    <Screen tab="/programs">
      <Back title="프로그램" right={<Save type="programs" id={p.id} name={p.name} />} />
      <section className="win">
        <div className="dots relative flex h-32 items-center justify-center border-b-2 border-line bg-[#bfe2fe]"><Cloud className="absolute top-4 left-5 w-20" /><IconArt name={p.icon} size={84} /></div>
        <div className="p-4">
          <p className="text-xs">{p.category} · {p.org}</p>
          <h1 className="title text-[36px]">{p.name}</h1>
          <p className="mt-2"><span className="tag tag-pink">{state === "closed" ? "신청 마감" : state === "soon" ? "신청 시작 전" : "신청 받는 중"}</span></p>
        </div>
      </section>
      <p className="text-sm leading-7">{p.intro}</p>
      <Win title="신청 정보" tone="blue">
        <dl className="px-4 py-1">{facts.map(([k, v]) => <div key={k} className="grid grid-cols-[88px_1fr] gap-2 border-b-2 border-dashed border-[#a9d0f5] py-3 text-[13px] last:border-0"><dt className="jua">{k}</dt><dd>{v}</dd></div>)}</dl>
      </Win>
      {p.env?.some(Boolean) && (
        <Win title="학습 환경" tone="blue">
          <dl className="px-4 py-1">{ENV_LABELS.map((k, i) => <div key={k} className="grid grid-cols-[120px_1fr] gap-2 border-b-2 border-dashed border-[#a9d0f5] py-3 text-[13px] last:border-0"><dt className="jua">{k}</dt><dd>{p.env![i] ?? "확인 필요"}{p.env![i] && p.match?.same.includes(p.env![i]) && <span className="tag tag-pink ml-2">나와 맞아요</span>}</dd></div>)}</dl>
          <p className="px-4 pb-3 text-xs">공고 내용을 읽고 WAYO가 붙인 태그예요.</p>
        </Win>
      )}
      <H2>이런 걸 해요</H2>
      <Stars items={p.todo} />
      {linked.length > 0 && <><H2>이어지는 진로</H2>{linked.map(c => <Row key={c.id} to={`/careers/${c.id}`} icon={c.icon} title={c.name} sub={c.kind === "job" ? "직업" : "전공"} />)}</>}
      <button type="button" className="btn btn-yellow" disabled={state === "closed"} onClick={() => {
        if (!p.url) return toast("예시 프로그램이라 연결할 신청 페이지가 없어요");
        track("apply_click", "programs", p.id);
        window.open(p.url, "_blank", "noopener");
      }}>
        {state === "closed" ? "신청이 마감됐어요" : <>신청 페이지 보기<ExternalLink size={16} /></>}
      </button>
      {state === "closed" && <Link to="/programs" className="chip mx-auto">다른 프로그램 보기</Link>}
      <p className="text-center text-xs opacity-75">정보 확인 날짜 {p.checkedAt.replaceAll("-", ".")}<br />{p.url ? "신청 전에 공식 페이지에서 다시 확인해 주세요" : "화면 속 기관, 금액, 날짜는 예시예요"}</p>
    </Screen>
  );
}
