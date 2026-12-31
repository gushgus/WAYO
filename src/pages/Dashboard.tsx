import { Link } from "react-router";
import { useGet, useStore } from "../api";
import { Folder, Friend, IconArt } from "../art";
import type { Program } from "../types";
import { H2, Loading, ProgramCard, Row, Save, Screen, Win } from "../ui";

export default function Dashboard() {
  const { careers, programs, tests, inProgress, saved } = useStore().data!;
  const result = tests[0]?.result;
  const next = result && !inProgress
    ? { title: <>나를 알아봤으니<br />길을 구경해 볼까요?</>, text: "테스트 결과와 이어지는 직업과 전공을 모아 뒀어요.", to: "/careers", button: "추천 진로 보기" }
    : inProgress
      ? { title: <>하던 테스트를<br />이어서 해볼까요?</>, text: "지금까지 고른 답은 저장되어 있어요.", to: "/test/play", button: "이어서 하기" }
      : { title: <>먼저 나를<br />알아볼까요?</>, text: "다섯 가지 영역을 살펴보면 이어지는 진로를 보여드려요.", to: "/test", button: "나 알아보기" };
  const recent = [
    ...saved.careers.slice(0, 2).flatMap(id => careers.find(c => c.id === id) ?? []).map(c => ({ ...c, to: `/careers/${c.id}`, label: c.kind === "job" ? "직업" : "전공" })),
    ...saved.programs.slice(0, 2).flatMap(id => programs.find(p => p.id === id) ?? []).map(p => ({ ...p, to: `/programs/${p.id}`, label: "프로그램" })),
  ];

  return (
    <Screen tab="/home">
      <Link to="/" className="jua flex items-center gap-2 text-lg"><img src="/art/star.svg" alt="" className="size-6" />WAYO</Link>
      <Win title="다음 한 단계" tone="blue">
        <div className="bg-gradient-to-b from-[#c4e5ff] to-[#eef9ff] p-4">
          <h1 className="title text-[38px]">{next.title}</h1>
          <div className="my-3 flex items-end justify-between gap-2"><p className="text-[13px] leading-6">{next.text}</p><Friend name="friends" height={70} /></div>
          <Link to={next.to} className="btn btn-yellow">{next.button}</Link>
        </div>
      </Win>

      <Row to="/compare" icon="plane" title="나라별 교육 비교" sub="한국 · 미국 · 독일의 배우는 환경 견주기" />

      {result && (
        <>
          <H2 aside={<Link to="/result" className="underline">결과 전체 보기</Link>}>지금의 나</H2>
          <ul className="flex flex-wrap gap-2">
            {result.keywords.map(k => <li key={k.area} className="chip !px-3"><Folder area={k.area} size={24} />{k.label}</li>)}
          </ul>
          <H2>나와 이어지는 진로</H2>
          {result.recommendations.slice(0, 3).map(r => {
            const c = careers.find(x => x.id === r.id);
            return c && (
              <article key={c.id} className="card relative flex items-center gap-3 p-3">
                <IconArt name={c.icon} />
                <div className="min-w-0 flex-1">
                  <h3 className="jua text-[15px]"><Link to={`/careers/${c.id}`} className="after:absolute after:inset-0">{c.name}</Link></h3>
                  <p className="text-xs">{r.reasons[0] ?? c.summary}</p>
                </div>
                <Save type="careers" id={c.id} name={c.name} />
              </article>
            );
          })}
          {!result.recommendations.length && <p className="card p-4 text-sm">딱 이어지는 진로를 아직 못 골랐어요. <Link to="/careers" className="underline">전체 진로를 둘러보세요.</Link></p>}
          <Fitting />
        </>
      )}

      {recent.length > 0 && (
        <>
          <H2>최근 저장했어요</H2>
          <div className="grid grid-cols-2 gap-2">
            {recent.map((x, i) => (
              <Link key={x.to} to={x.to} className={`card p-3 ${i % 3 ? "!bg-sky" : "!bg-[#fff5bd]"}`}>
                <IconArt name={x.icon} />
                <span className="mt-2 block text-xs">{x.label}</span>
                <strong className="jua font-normal">{x.name}</strong>
              </Link>
            ))}
          </div>
        </>
      )}
    </Screen>
  );
}

function Fitting() {
  const { data, error, retry } = useGet<{ items: (Program & { reasons: string[] })[] }>("/me/program-recommendations");
  return (
    <>
      <H2 aside={<Link to="/programs" className="underline">경험 더 찾기</Link>}>지금 해볼 수 있는 경험</H2>
      {!data ? <Loading error={error} retry={retry} />
        : data.items.length ? data.items.slice(0, 2).map(p => <ProgramCard key={p.id} program={p} reason={`${p.reasons.join(". ")}.`} />)
        : <p className="card p-4 text-sm">지금 신청할 수 있는 것 가운데 딱 이어지는 경험은 아직 없어요.</p>}
    </>
  );
}
