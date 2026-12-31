import { Check, ExternalLink } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useStore } from "../api";
import { Friend } from "../art";
import type { Country } from "../types";
import { Back, H2, Screen, Sheet } from "../ui";

const KEY = "wayo-countries";
const ROWS = ["교육 방식", "학습 환경", "대표 분야", "언어", "1년 학비", "생활비", "지원 조건", "기간", "학기 시작", "비자", "장학금"];
/** 일부 자료에만 있어서, 값이 있을 때만 보이는 항목 */
const EXTRA_ROWS = ["국내 학력 인정"];
const DAAD = "https://www.daad-korea.org/ko/study-and-research-in-germany/studying-in-germany/planning/undergraduate/";
const CHECKED_AT = "2026.12.29";

export function Compare() {
  const { countries, tests } = useStore().data!;
  const [ids, setIds] = useState(() => JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as string[]);
  const [adding, setAdding] = useState<Country>();
  const result = tests[0]?.result;
  // 시안은 "개념" 대신 "이론"으로 적는다. "둘 다"는 어느 나라와도 같다고 표시하지 않는다.
  const mine = result?.env.filter(e => e.label !== "둘 다").map(e => (e.label === "개념" ? "이론" : e.label)) ?? [];
  const chosen = countries.filter(c => ids.includes(c.code));

  const save = (next: string[]) => {
    sessionStorage.setItem(KEY, JSON.stringify(next));
    setIds(next);
  };
  const toggle = (c: Country) => {
    if (ids.includes(c.code)) return save(ids.filter(x => x !== c.code));
    if (chosen.length >= 2) return setAdding(c);
    save([...ids, c.code]);
  };
  const cell = (c: Country | undefined, row: string) =>
    !c ? null : c.info[row] ?? <span className="tag tag-pink">확인 필요</span>;

  return (
    <Screen tab="/careers">
      <Back title="교육 환경 비교" />
      <div className="flex items-center justify-between"><h1 className="title text-[40px]">어디에서, 어떻게<br />배우고 싶나요?</h1><Friend name="cloud" height={84} /></div>

      <section className="card !bg-[#fff5bd] p-3">
        {result ? (
          <>
            <h2 className="jua text-sm">테스트에서 고른 학습 환경</h2>
            {mine.length ? (
              <>
                <p className="mt-2 flex flex-wrap gap-1.5">{mine.map(t => <span key={t} className="tag !bg-sun">{t}</span>)}</p>
                <p className="mt-2 text-[13px] leading-6">같은 특징이 있는 나라는 노란색으로 표시했어요.</p>
              </>
            ) : <p className="mt-2 text-[13px] leading-6">어느 방식이든 괜찮은 편이라 따로 표시한 특징이 없어요.</p>}
          </>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm leading-7">나를 알아보면 나와 같은 특징을 표시해 줄게요</p>
            <Link to="/test" className="btn btn-yellow">나 알아보기</Link>
          </div>
        )}
      </section>

      <H2>나라 고르기</H2>
      {countries.map(c => {
        const on = ids.includes(c.code);
        return (
          <article key={c.code} className="card p-3">
            <h3 className="jua">{c.name}</h3>
            <p className="text-xs leading-6">{c.summary}</p>
            <p className="mt-2 flex flex-wrap gap-1.5">{c.tags.map(t => <span key={t} className={`tag ${mine.includes(t) ? "!bg-sun" : ""}`}>{t}{mine.includes(t) && <span className="sr-only"> (나와 같아요)</span>}</span>)}</p>
            <button type="button" aria-pressed={on} aria-label={`${c.name} ${on ? "비교에서 빼기" : "비교에 담기"}`} onClick={() => toggle(c)} className="chip mt-3 w-full justify-center gap-1 !rounded-lg">
              {on && <Check size={14} aria-hidden="true" />}{on ? "비교에 담았어요" : "비교에 담기"}
            </button>
          </article>
        );
      })}

      <H2 aside="한 번에 두 나라">나란히 비교하기</H2>
      {!chosen.length ? <p className="card p-4 text-sm">비교할 나라를 두 곳 골라 보세요</p> : (
        <table className="card w-full table-fixed border-separate border-spacing-0 overflow-hidden text-[13px]">
          <thead>
            <tr>
              {chosen.map(c => <th key={c.code} scope="col" className="jua bg-sun p-3 text-left font-normal [&:nth-child(2)]:border-l-2 [&:nth-child(2)]:border-l-line/30">{c.name}</th>)}
              {chosen.length < 2 && <th scope="col" className="bg-sun p-3"><span className="sr-only">아직 고르지 않은 나라</span></th>}
            </tr>
          </thead>
          {[...ROWS, ...EXTRA_ROWS.filter(r => countries.some(c => c.info[r]))].map((row, i) => (
            <tbody key={row}>
              <tr><th colSpan={2} scope="rowgroup" className="jua bg-sky px-3 py-1 text-left text-xs font-normal">{row}</th></tr>
              <tr>
                {chosen.map(c => <td key={c.code} className="p-3 align-top leading-5 whitespace-pre-line [&:nth-child(2)]:border-l-2 [&:nth-child(2)]:border-l-line/30">{cell(c, row)}</td>)}
                {chosen.length < 2 && <td className="p-3 align-top leading-5 opacity-75">{i === 0 && "비교할 나라를 하나 더 담아 보세요"}</td>}
              </tr>
            </tbody>
          ))}
        </table>
      )}

      {ids.includes("de") && (
        <section className="card flex flex-col gap-2 !bg-[#fff5bd] p-3">
          <h2 className="jua text-sm">직업계고 학생이라면</h2>
          <p className="text-[13px] leading-6">독일은 직업계고의 지원 조건이 달라요. 지원하기 전에 꼭 확인해 보세요.</p>
          <a href={DAAD} target="_blank" rel="noreferrer" className="btn !min-h-12 !text-base">독일 지원 조건 확인하기<ExternalLink size={16} aria-hidden="true" /></a>
        </section>
      )}
      <p className="text-center text-xs leading-6 opacity-75">학교와 전공마다 다를 수 있어요<br />정보 확인 날짜 {CHECKED_AT}</p>

      {adding && (
        <Sheet title="어떤 나라와 바꿀까요?" onClose={() => setAdding(undefined)}>
          <p className="text-sm leading-7">한 번에 두 나라까지 비교할 수 있어요.</p>
          {chosen.map(c => <button key={c.code} type="button" className="pick justify-center" onClick={() => { save([...ids.filter(x => x !== c.code), adding.code]); setAdding(undefined); }}>{c.name} 빼고 {adding.name} 담기</button>)}
        </Sheet>
      )}
    </Screen>
  );
}
