import { Link, useParams } from "react-router";
import { useStore } from "../api";
import { Folder, Friend } from "../art";
import { AREAS, type Area, type Ranked, type Result as R } from "../types";
import { Notice, Screen, Win } from "../ui";
import { INTERESTS, STRENGTHS } from "../../worker/traits";

const COLORS = ["bg-sun", "bg-[#fff0ae]", "bg-sky"];
const INTEREST_TEXT = Object.fromEntries(INTERESTS.map(x => [x.id, x.text]));
const STRENGTH_TEXT = Object.fromEntries(STRENGTHS.map(x => [x.id, [x.text, x.grow]]));

const Bars = ({ data }: { data: Ranked }) => (
  <ul className="flex flex-col gap-2">
    {data.all.map(x => (
      <li key={x.id} className="grid grid-cols-[84px_1fr_28px] items-center gap-2 text-xs">
        <span className="jua">{x.label}</span>
        <span className="h-3.5 overflow-hidden rounded-full border-2 border-line bg-white"><i className={`block h-full ${data.top.includes(x.id) ? "bg-[#ffd33d]" : "bg-[#bfe0ff]"}`} style={{ width: `${x.score}%` }} /></span>
        <span className="text-right">{x.score}</span>
      </li>
    ))}
  </ul>
);

function body(area: Area, r: R) {
  if (area === "interest") return (
    <>
      <h3 className="jua">{r.interest.note || "대표 흥미"}</h3>
      {r.interest.top.map(id => <p key={id} className="text-[13px] leading-6"><span className="tag mr-2">{r.interest.all.find(x => x.id === id)!.label}</span>{INTEREST_TEXT[id]}</p>)}
      <Bars data={r.interest} />
    </>
  );
  if (area === "strength") {
    const low = r.strength.all.filter(x => x.sum <= 6);
    return (
      <>
        <h3 className="jua">{r.strength.note || "대표 강점"}</h3>
        {r.strength.top.map(id => <div key={id} className="text-[13px] leading-6"><p><span className="tag mr-2">{r.strength.all.find(x => x.id === id)!.label}</span>{STRENGTH_TEXT[id][0]}</p><p className="text-xs">더 키우는 방법: {STRENGTH_TEXT[id][1]}</p></div>)}
        {!r.strength.note && <Bars data={r.strength} />}
        {!r.strength.note && low.length > 0 && <div className="rounded-xl bg-sky p-3 text-[13px] leading-6"><strong className="jua font-normal">아직 덜 써 본 힘: {low.map(x => x.label).join(", ")}</strong><p>이 힘은 아직 쓸 기회가 적었을 수 있어요. 능력이 없다는 뜻이 아니며, 경험하면서 달라질 수 있어요.</p></div>}
      </>
    );
  }
  if (area === "value") return (
    <>
      <h3 className="jua">이것을 중요하게 여겨요</h3>
      <ul className="flex flex-col gap-2">{r.values.map((x, i) => <li key={x.id} className={`rounded-xl border-2 border-line p-3 ${COLORS[i % 3]}`}><strong className="jua font-normal">{x.label}</strong><p className="text-[13px] leading-6">{x.text}</p></li>)}</ul>
      {r.expectation && <p className="rounded-xl bg-pink p-3 text-[13px] leading-6">{r.expectation}</p>}
    </>
  );
  if (area === "env") return (
    <ul className="flex flex-col gap-4">
      {r.env.map(x => (
        <li key={x.left}>
          <div className="jua mb-2 flex justify-between text-xs"><span>{x.left}</span><span>{x.right}</span></div>
          <div role="img" aria-label={`${x.left}와 ${x.right} 가운데 ${x.label}`} className="relative h-3.5 rounded-full border-2 border-line bg-gradient-to-r from-[#a9d6ff] to-[#fdefae]">
            <img src="/art/star.svg" alt="" className="absolute -top-2.5 size-8 -translate-x-1/2" style={{ left: `${50 + x.score * 10.5}%` }} />
          </div>
          <p className="mt-2 text-[13px] leading-6">{x.text}</p>
          {x.place && <p className="text-xs">어울리는 환경: {x.place}</p>}
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <h3 className="jua">{r.explore.state}</h3>
      <p className="text-[13px] leading-6">{r.explore.text}</p>
      <p className="rounded-xl bg-[#fff5bd] p-3 text-[13px] leading-6">추천하는 다음 행동: {r.explore.next}</p>
    </>
  );
}

export default function Result() {
  const { id } = useParams();
  const { tests } = useStore().data!;
  const test = id ? tests.find(t => t.id === Number(id)) : tests[0];
  if (!test) return (
    <Screen tab="/test"><Notice title="아직 결과가 없어요"><p className="text-sm">나 알아보기를 마치면 여기에서 볼 수 있어요.</p><Link to="/test" className="btn btn-yellow">나 알아보기</Link></Notice></Screen>
  );
  const r = test.result;
  return (
    <Screen tab="/test">
      <div className="mt-4 -mb-4 flex items-end justify-between gap-2"><Friend name="friends" height={84} /><p className="card jua mb-4 !rounded-2xl px-4 py-3 text-[13px]">다섯 영역을 다 돌아봤어요!</p></div>
      <section className="win p-4">
        <h1 className="title text-[36px]">{r.headline}</h1>
        <p className="mt-3 text-sm leading-7">{r.summary}</p>
      </section>
      {r.retake && <p className="card !bg-pink p-3 text-[13px] leading-6">빠르게 답했거나 비슷한 답이 많았어요. 시간이 날 때 천천히 다시 해 보면 더 나다운 결과를 볼 수 있어요.</p>}
      {r.overlap.length > 0 && (
        <Win title="좋아하는 것과 잘하는 것">
          <ul className="flex flex-col gap-3 p-4">{r.overlap.map(x => <li key={x.name + x.label} className="text-[13px] leading-6"><span className="jua">{x.label}</span> <span className="tag">{x.name}</span><p>{x.text}</p></li>)}</ul>
        </Win>
      )}
      {r.fields.length > 0 && <div className="card p-3"><h2 className="jua mb-2">탐색해 볼 분야</h2><p className="flex flex-wrap gap-1.5">{r.fields.map(f => <span key={f} className="tag">{f}</span>)}</p></div>}
      {AREAS.map((a, i) => (
        <Win key={a.id} title={<><Folder area={a.id} size={24} />{a.label}</>} tone={i % 2 ? "blue" : "yellow"}>
          <div className="flex flex-col gap-3 p-4">{body(a.id, r)}</div>
          <details className="mx-4 border-t-2 border-dashed border-[#a9d0f5]">
            <summary className="jua min-h-11 cursor-pointer py-3 text-[13px]">어떤 답에서 나왔나요?</summary>
            <dl className="flex flex-col gap-2 pb-4 text-[13px]">
              {r.answers[a.id].map(x => <div key={x.q}><dt className="opacity-75">{x.q}</dt><dd className="font-medium">{x.a}</dd></div>)}
            </dl>
          </details>
        </Win>
      ))}
      <p className="card !bg-[#fff5bd] p-3 text-[13px] leading-6">이 결과는 오늘의 답변을 정리한 참고자료예요. 성격이나 능력을 판정하지 않으며, 새로운 경험을 하면 달라질 수 있어요.</p>
      <Link to="/careers" className="btn btn-yellow">나와 이어지는 진로 보기</Link>
      <Link to="/test/play" className="chip mx-auto">다시 테스트하기</Link>
    </Screen>
  );
}
