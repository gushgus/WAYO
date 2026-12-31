import { ChevronDown, ExternalLink } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { toast, useStore, useView } from "../api";
import { Cloud, Friend, IconArt } from "../art";
import type { Course } from "../types";
import { Back, H2, Notice, Row, Save, Screen, Sheet, Win } from "../ui";
import { Stars } from "./Careers";

const KEY = "wayo-compare";
const picked = () => JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as string[];

function useCompare() {
  const [ids, setIds] = useState(picked);
  const toggle = (id: string) => {
    if (!ids.includes(id) && ids.length >= 2) return toast("한 번에 두 과정까지 비교할 수 있어요");
    const next = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id];
    sessionStorage.setItem(KEY, JSON.stringify(next));
    setIds(next);
  };
  return [ids, toggle] as const;
}

const FILTERS = {
  country: { label: "국내와 해외", options: ["국내와 해외", "국내", "해외"] },
  language: { label: "언어", options: ["언어", "한국어", "영어"] },
  cost: { label: "비용", options: ["비용", "무료", "연 500만 원 이하"] },
};
type Key = keyof typeof FILTERS;

export function Compare() {
  const { careers, courses, tests } = useStore().data!;
  const [params, setParams] = useSearchParams();
  const majors = careers.filter(c => c.kind === "major");
  const major = majors.find(c => c.id === params.get("major")) ?? majors[0];
  const result = tests[0]?.result;
  const [together, setTogether] = useState(result?.together ?? 50);
  const [practice, setPractice] = useState(result?.practice ?? 50);
  const [filter, setFilter] = useState({ country: "국내와 해외", language: "언어", cost: "비용" });
  const [sheet, setSheet] = useState<Key | "major" | "">("");
  const [ids, toggle] = useCompare();

  const distance = (c: Course) => Math.abs(c.together - together) + Math.abs(c.practice - practice);
  const list = courses.filter(c => c.majorId === major.id
    && (filter.country === "국내와 해외" || (filter.country === "국내") === (c.country === "한국"))
    && (filter.language === "언어" || c.language.startsWith(filter.language))
    && (filter.cost === "비용" || (c.tuitionWon !== null && c.tuitionWon <= (filter.cost === "무료" ? 0 : 5_000_000))))
    .sort((a, b) => distance(a) - distance(b));
  const chosen = ids.map(id => courses.find(c => c.id === id)!).filter(c => c?.majorId === major.id);
  const rows: [string, (c: Course) => string][] = [
    ["교육 방식", c => c.style], ["학습 환경", c => c.tags[1]], ["언어", c => c.language],
    ["비용", c => `교육비 ${c.tuition}\n생활비 ${c.living}`], ["지원 조건", c => c.requirement], ["기간", c => c.period],
  ];

  return (
    <Screen tab="/careers">
      <Back title="교육 환경 비교" />
      <div className="flex items-center justify-between"><h1 className="title text-[40px]">어디에서, 어떻게<br />배우고 싶나요?</h1><Friend name="cloud" height={84} /></div>
      <H2>비교할 전공</H2>
      <button type="button" onClick={() => setSheet("major")} className="card jua flex min-h-12 items-center gap-3 px-3"><IconArt name={major.icon} size={28} /><span className="flex-1 text-left">{major.name}</span><ChevronDown size={18} /></button>
      <Win title="내가 원하는 학습 환경">
        <div className="flex flex-col gap-4 p-4">
          {([["혼자", "함께", together, setTogether], ["이론", "실습", practice, setPractice]] as const).map(([l, r, v, set]) => (
            <label key={l}><span className="jua mb-2 flex justify-between text-xs"><span>{l}</span><span>{r}</span></span>
              <input type="range" className="star" value={v} onChange={e => set(Number(e.target.value))} aria-label={`${l}에서 ${r}까지`} /></label>
          ))}
          <p className="text-xs">{result ? "테스트 결과로 미리 채웠어요. " : ""}별을 움직이면 가까운 과정부터 보여요.</p>
        </div>
      </Win>
      <H2>조건</H2>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(FILTERS) as Key[]).map(k => <button key={k} type="button" aria-pressed={filter[k] !== FILTERS[k].label} onClick={() => setSheet(k)} className="chip">{filter[k]}<ChevronDown size={14} /></button>)}
      </div>

      <H2>과정 {list.length}개</H2>
      {!list.length && <p className="card p-4 text-sm">조건에 맞는 예시 과정이 없어요. 조건을 바꾸거나 다른 전공을 골라 보세요.</p>}
      {list.map(c => (
        <article key={c.id} className="card relative p-3">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-xl bg-sky"><IconArt name={c.icon} size={34} /></span>
            <div className="min-w-0 flex-1"><h3 className="jua"><Link to={`/courses/${c.id}`} className="underline-offset-4 hover:underline">{c.name}</Link></h3><p className="text-xs">{c.school} · {c.country}</p></div>
            <Save type="courses" id={c.id} name={c.name} />
          </div>
          <p className="mt-3 flex flex-wrap gap-1.5">{c.tags.map(t => <span key={t} className="tag">{t}</span>)}</p>
          <button type="button" aria-pressed={ids.includes(c.id)} onClick={() => toggle(c.id)} className="chip mt-3 w-full !rounded-lg">{ids.includes(c.id) ? "✓ 비교에 담았어요" : "비교에 담기"}</button>
        </article>
      ))}

      <H2 aside="한 번에 두 과정">나란히 비교하기</H2>
      {chosen.length < 2 ? <p className="card p-4 text-sm">과정 두 개를 담으면 여기에서 비교해요.</p> : (
        <table className="card w-full table-fixed border-separate border-spacing-0 overflow-hidden text-[13px]">
          <thead><tr>{chosen.map(c => <th key={c.id} scope="col" className="jua bg-sun p-3 text-left font-normal">{c.country}<br />{c.school}</th>)}</tr></thead>
          {rows.map(([label, get]) => (
            <tbody key={label}>
              <tr><th colSpan={2} scope="rowgroup" className="jua bg-sky px-3 py-1 text-left text-xs font-normal">{label}</th></tr>
              <tr>{chosen.map(c => <td key={c.id} className="p-3 align-top whitespace-pre-line">{get(c)}</td>)}</tr>
            </tbody>
          ))}
        </table>
      )}
      <p className="text-center text-xs opacity-75">화면 속 기관, 금액, 날짜는 예시예요</p>

      {sheet && (
        <Sheet title={sheet === "major" ? "비교할 전공 고르기" : FILTERS[sheet].label} onClose={() => setSheet("")}>
          {sheet === "major"
            ? majors.map(m => <button key={m.id} type="button" aria-pressed={m.id === major.id} className="pick gap-3" onClick={() => { setParams({ major: m.id }, { replace: true }); setSheet(""); }}><IconArt name={m.icon} size={28} />{m.name}</button>)
            : FILTERS[sheet].options.map((o, i) => <button key={o} type="button" aria-pressed={filter[sheet] === o} className="pick" onClick={() => { setFilter({ ...filter, [sheet]: o }); setSheet(""); }}>{i ? o : "전체"}</button>)}
        </Sheet>
      )}
    </Screen>
  );
}

export function CourseDetail() {
  const { id } = useParams();
  const { courses, careers, tests } = useStore().data!;
  const [ids, toggle] = useCompare();
  const c = courses.find(x => x.id === id);
  useView("courses", c?.id);
  if (!c) return <Screen tab="/careers"><Back /><Notice title="없는 과정이에요"><Link to="/compare" className="btn btn-yellow">비교 화면으로</Link></Notice></Screen>;
  const result = tests[0]?.result;
  const major = careers.find(x => x.id === c.majorId)!;
  const match: string[] = [], differ: string[] = [];
  if (result) {
    const check = (mine: number, theirs: number, low: string, high: string) =>
      Math.abs(mine - 50) < 25 ? undefined : (mine >= 50) === (theirs >= 50)
        ? match.push(`‘${mine >= 50 ? high : low}’ 배우고 싶은 마음과 이어져요.`)
        : differ.push(`이 과정은 ‘${theirs >= 50 ? high : low}’ 배우는 비중이 더 커요.`);
    check(result.together, c.together, "혼자", "함께");
    check(result.practice, c.practice, "이론으로", "실습하며");
  }
  const facts = [["교육비", c.tuition], ["생활비", c.living], ["언어", c.language], ["지원 자격", c.requirement], ["기간", c.period], ["기숙사", c.dorm || "확인 필요"]];

  return (
    <Screen tab="/careers">
      <Back title="교육 환경" right={<Save type="courses" id={c.id} name={c.name} />} />
      <section className="win">
        <div className="dots relative flex h-32 items-center justify-center border-b-2 border-line bg-[#bfe2fe]"><Cloud className="absolute top-4 left-5 w-20" /><IconArt name={c.icon} size={84} /></div>
        <div className="p-4"><h1 className="title text-[38px]">{c.name}</h1><p className="text-sm">{c.school}</p>
          <p className="mt-3 flex flex-wrap gap-2">{[c.country, c.years, c.style].map(t => <span key={t} className="chip !min-h-8 !text-xs">{t}</span>)}</p></div>
      </section>
      <H2>내가 원하는 환경과 비교하면</H2>
      {!result && <p className="card p-4 text-sm">나 알아보기를 마치면 비교해 드려요.</p>}
      {match.length > 0 && <div className="card flex gap-3 !bg-[#fff5bd] p-3"><Friend name="flower" height={48} /><div><h3 className="jua text-sm">잘 맞는 점</h3><p className="text-[13px] leading-6">{match.join(" ")}</p></div></div>}
      {differ.length > 0 && <div className="card flex gap-3 !bg-sky p-3"><Friend name="ghost" height={48} /><div><h3 className="jua text-sm">조금 다른 점</h3><p className="text-[13px] leading-6">{differ.join(" ")}</p></div></div>}
      <Win title="한눈에 보는 조건" tone="blue">
        <dl className="px-4 py-1">{facts.map(([k, v]) => <div key={k} className="grid grid-cols-[88px_1fr] gap-2 border-b-2 border-dashed border-[#a9d0f5] py-3 text-[13px] last:border-0"><dt className="jua">{k}</dt><dd>{v === "확인 필요" ? <span className="tag tag-pink">{v}</span> : v}</dd></div>)}</dl>
      </Win>
      <H2>이렇게 배워요</H2>
      <Stars items={c.learn} />
      <H2>관련 전공과 직업</H2>
      <Row to={`/careers/${major.id}`} icon={major.icon} title={major.name} sub="전공" />
      {major.related.map(i => careers.find(x => x.id === i)!).map(j => <Row key={j.id} to={`/careers/${j.id}`} icon={j.icon} title={j.name} sub="직업" />)}
      <button type="button" className="btn btn-yellow" onClick={() => toast("예시 과정이라 연결할 공식 사이트가 없어요")}>공식 사이트 보기<ExternalLink size={16} /></button>
      <button type="button" className="btn !min-h-12 !text-base" aria-pressed={ids.includes(c.id)} onClick={() => toggle(c.id)}>{ids.includes(c.id) ? "✓ 비교에 담았어요" : "비교에 담기"}</button>
      <p className="text-center text-xs opacity-75">정보 확인 날짜 {c.checkedAt.replaceAll("-", ".")}<br />화면 속 기관, 금액, 날짜는 예시예요</p>
    </Screen>
  );
}
