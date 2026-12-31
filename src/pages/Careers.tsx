import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { api, useCareer, useGet, useStore, useView } from "../api";
import { Cloud, Friend, IconArt } from "../art";
import type { Career } from "../types";
import { Back, H2, Loading, Notice, ProgramCard, Row, Save, Screen, SearchBox, Win } from "../ui";

const PAGE = 20;

type Found = { key: string; items: Career[]; total: number; next: string | null; error: string; busy: boolean };

/** 조건에 맞는 직업·전공을 20개씩 받는다. query 가 바뀌면 처음부터 다시 받는다. */
function useCareerPages(query: string) {
  const [found, setFound] = useState<Found>({ key: "", items: [], total: 0, next: null, error: "", busy: true });
  const latest = useRef(query);
  latest.current = query;

  async function get(before: Career[], cursor: string | null) {
    // 새 답이 올 때까지 보이던 목록을 둔다. 비우면 화면이 짧아져 위로 튄다.
    setFound(f => ({ ...f, error: "", busy: true }));
    try {
      const r = await api<{ items: Career[]; total: number; nextCursor: string | null }>(`/careers?${query}&limit=${PAGE}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
      // 늦게 온 예전 조건의 답은 버린다.
      if (latest.current === query) setFound({ key: query, items: [...before, ...r.items], total: r.total, next: r.nextCursor, error: "", busy: false });
    } catch (e) {
      if (latest.current === query) setFound(f => ({ ...f, key: query, items: before, next: cursor, error: (e as Error).message, busy: false }));
    }
  }
  useEffect(() => {
    const timer = setTimeout(() => void get([], null), 250);
    return () => clearTimeout(timer);
  }, [query]);

  const mine = found.key === query;
  const kind = (q: string) => new URLSearchParams(q).get("kind");
  return {
    items: mine || kind(found.key) === kind(query) ? found.items : [],
    total: mine ? found.total : undefined,
    more: mine && !!found.next,
    busy: !mine || found.busy,
    error: mine ? found.error : "",
    loadMore: () => void get(found.items, found.next),
    retry: () => void get(found.items, found.items.length ? found.next : null),
  };
}

function Recommended({ career: c, reason }: { career: Career; reason: string }) {
  return (
    <article className="card relative p-3">
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-xl bg-sky"><IconArt name={c.icon} size={34} /></span>
        <div className="min-w-0 flex-1">
          <h3 className="jua"><Link to={`/careers/${c.id}`} className="after:absolute after:inset-0">{c.name}</Link></h3>
          <p className="text-xs">{c.summary}</p>
        </div>
        <Save type="careers" id={c.id} name={c.name} />
      </div>
      {reason && <p className="mt-3 rounded-lg bg-[#fff5bd] px-3 py-2 text-[13px] leading-6">{reason}</p>}
    </article>
  );
}

export function CareerList() {
  const { careers, tests } = useStore().data!;
  const [params, setParams] = useSearchParams();
  const kind = params.get("kind") === "major" ? "major" : "job";
  const field = params.get("field") ?? "전체";
  const result = tests[0]?.result;
  const word = params.get("q") ?? "";
  const set = (k: string, f: string, q = word) => setParams({ kind: k, ...(f !== "전체" && { field: f }), ...(q && { q }) }, { replace: true, preventScrollReset: true });
  const of = (list: { id: string; reasons: string[] }[] = []) => list.map(r => ({ r, c: careers.find(c => c.id === r.id)! })).filter(x => x.c?.kind === kind);
  const recommended = of(result?.recommendations), surprise = of(result?.surprise);
  const filters = useGet<{ jobFields: { name: string }[]; majorFields: { name: string }[] }>("/fields");
  const names = (kind === "job" ? filters.data?.jobFields : filters.data?.majorFields)?.map(x => x.name) ?? [];
  const fields = ["전체", ...names.sort((a, b) => Number(a === "그 밖의 분야") - Number(b === "그 밖의 분야"))];
  const list = useCareerPages(new URLSearchParams({ kind, ...(field !== "전체" && { fieldId: field }), ...(word.trim() && { q: word.trim() }) }).toString());

  return (
    <Screen tab="/careers">
      <h1 className="title text-[42px]">어떤 길이 있는지<br />둘러볼까요?</h1>
      <div className="grid grid-cols-2 gap-2">
        {([["job", "직업"], ["major", "전공"]] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => set(k, "전체")} className="pick jua justify-center">{label}</button>)}
      </div>

      <H2>나와 이어지는 추천</H2>
      {!result && <p className="card p-4 text-sm">나 알아보기를 마치면 추천 이유와 함께 보여드려요. <Link to="/test" className="underline">테스트하러 가기</Link></p>}
      {result && !recommended.length && <p className="card p-4 text-sm">이번 답에서는 딱 이어지는 {kind === "job" ? "직업" : "전공"}을 고르지 못했어요. 아래에서 둘러보세요.</p>}
      {recommended.map(x => <Recommended key={x.c.id} career={x.c} reason={x.r.reasons[0]} />)}

      {surprise.length > 0 && (
        <Win title="의외의 가능성">
          <div className="flex flex-col gap-3 bg-sky p-3">
            <p className="text-xs">관심 분야 밖에서 골라 봤어요. 가볍게 구경해 보세요.</p>
            {surprise.map(x => <Recommended key={x.c.id} career={x.c} reason={x.r.reasons[0]} />)}
          </div>
        </Win>
      )}

      {/* 결과가 적어도 검색창이 제자리에 있도록 한 화면 높이를 지킨다. */}
      <div className="flex min-h-dvh flex-col gap-4">
        <H2 aside={list.total === undefined ? undefined : `${list.total}개`}>전체 보기</H2>
        <SearchBox value={word} onChange={q => set(kind, field, q)} label={`${kind === "job" ? "직업" : "전공"} 검색`} placeholder={kind === "job" ? "직업 이름이나 하는 일" : "전공 이름이나 배우는 것"} />
        {filters.error
          ? <Loading error={filters.error} retry={filters.retry} />
          : <div className="flex flex-wrap gap-2">{fields.map(f => <button key={f} type="button" aria-pressed={field === f} onClick={() => set(kind, f)} className="chip">{f}</button>)}</div>}
        {list.total === 0 && <p className="card p-4 text-sm">찾는 것이 없어요. 검색어를 줄이거나 분야를 ‘전체’로 바꿔 보세요.</p>}
        {list.items.length > 0 && <ul className="card px-3">
          {list.items.map(c => (
            <li key={c.id} className="border-b-2 border-dashed border-[#a9d0f5] last:border-0">
              <Link to={`/careers/${c.id}`} className="block py-3"><strong className="jua block text-[15px] font-normal">{c.name}</strong><span className="text-xs">{c.summary}</span></Link>
            </li>
          ))}
        </ul>}
        {(list.busy || list.error) && <Loading error={list.error} retry={list.retry} />}
        {list.more && !list.busy && !list.error && <button type="button" className="btn btn-yellow" onClick={list.loadMore}>더 보기</button>}
      </div>
    </Screen>
  );
}

const Stars = ({ items }: { items: string[] }) => (
  <ul className="card flex flex-col gap-3 p-4">{items.map(x => <li key={x} className="flex gap-3 text-sm"><img src="/art/star.svg" alt="" className="mt-0.5 size-4" />{x}</li>)}</ul>
);
export { Stars };

export function CareerDetail() {
  const { id } = useParams();
  const { careers, programs, tests } = useStore().data!;
  const { career: c, ready, error, retry } = useCareer(careers.find(x => x.id === id));
  useView("careers", c?.id);
  if (!c) return <Screen tab="/careers"><Back /><Notice title="없는 진로예요"><Link to="/careers" className="btn btn-yellow">진로 목록으로</Link></Notice></Screen>;
  const result = tests[0]?.result;
  const match = result && [...result.recommendations, ...result.surprise].find(r => r.id === c.id);
  const related = c.related.map(i => careers.find(x => x.id === i)!).filter(Boolean);
  const similar = c.similar.map(i => careers.find(x => x.id === i)!).filter(Boolean);
  const linked = programs.filter(p => p.careers.includes(c.id));
  const job = c.kind === "job";

  return (
    <Screen tab="/careers">
      <Back title={job ? "직업" : "전공"} right={<Save type="careers" id={c.id} name={c.name} />} />
      <section className="win">
        <div className="dots relative flex h-36 items-center justify-center gap-10 border-b-2 border-line bg-[#bfe2fe]">
          <Cloud className="absolute top-4 left-5 w-20" />
          {!job && <Friend name="cloud" height={96} className="relative" />}
          <IconArt name={c.icon} size={84} />
        </div>
        <div className="p-4"><h1 className="title text-[38px]">{c.name}</h1><p className="mt-2 text-sm">{c.summary}</p></div>
      </section>

      <H2>나와 이어지는 이유</H2>
      <p className="card !bg-[#fff5bd] p-3 text-[13px] leading-6">{match?.reasons.join(" ") || (result ? "이번 테스트 답과 뚜렷하게 이어지지는 않았어요. 궁금하다면 가볍게 살펴보세요." : "나 알아보기를 마치면 이유를 보여드려요.")}</p>
      {result && (
        <>
          <H2>확인할 질문</H2>
          <ul className="card flex flex-col gap-3 p-4">{result.values.map(v => <li key={v.id} className="text-sm leading-6"><span className="tag mr-2">{v.label}</span>{v.question}</li>)}</ul>
        </>
      )}
      {!ready && (error
        ? <div className="card flex flex-col items-center gap-3 p-4 text-sm"><p>{error}</p><button type="button" className="chip" onClick={retry}>다시 시도</button></div>
        : <p className="card p-4 text-sm" role="status">자세한 내용을 불러오고 있어요</p>)}
      {c.list.length > 0 && <><H2>{job ? "실제로 하는 일" : "배우는 내용"}</H2><Stars items={c.list} /></>}

      {c.env && c.env.length > 0 && (
        <Win title={!c.source ? "일하는 환경" : job ? "일하는 환경과 준비" : "준비하며 살펴볼 것"} tone="blue">
          <dl className="px-4 py-1">{c.env.map(([k, v]) => <div key={k} className="grid grid-cols-[88px_1fr] gap-2 border-b-2 border-dashed border-[#a9d0f5] py-3 text-[13px] last:border-0"><dt className="jua">{k}</dt><dd>{v}</dd></div>)}</dl>
        </Win>
      )}
      {c.future && <><H2>앞으로의 변화</H2><div className="card !bg-sky p-3 text-[13px] leading-6">{c.future}<p className="mt-1 text-xs">출처와 기준 연도: {c.source ?? <span className="tag tag-pink">확인 필요</span>}</p></div></>}
      {!job && (
        <>
          {c.methods && <><H2>수업 방식</H2><p className="text-[13px] leading-6">{c.methods}</p></>}
          <Link to="/compare" className="btn btn-yellow">교육 환경 비교하기</Link>
        </>
      )}

      {related.length > 0 && <><H2>{job ? "관련 전공" : "이어지는 직업"}</H2>{related.map(x => <Row key={x.id} to={`/careers/${x.id}`} icon={x.icon} title={x.name} sub={x.summary} />)}</>}
      {linked.length > 0 && <><H2>관련 프로그램</H2>{linked.map(p => <ProgramCard key={p.id} program={p} />)}</>}
      {similar.length > 0 && <><H2>{job ? "비슷한 직업" : "비슷한 전공"}</H2><div className="flex flex-wrap gap-2">{similar.map(x => <Link key={x.id} to={`/careers/${x.id}`} className="chip">{x.name}</Link>)}</div></>}
      <p className="text-center text-xs opacity-75">{c.source ? `출처: ${c.source}` : ready && "화면 속 기관, 금액, 날짜는 예시예요"}</p>
    </Screen>
  );
}
