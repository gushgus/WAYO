import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api, logout, signOut, toast, useStore } from "../api";
import { Friend } from "../art";
import type { Ranked, Result, TestRow } from "../types";
import { H2, ProgramCard, Row, Screen, Sheet, Win } from "../ui";

const TABS = [["careers", "직업과 전공"], ["programs", "프로그램"]] as const;

export function Leave({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true);
    try {
      await api("/me", "DELETE");
      signOut("/");
      toast("탈퇴했어요");
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <Sheet title="정말 탈퇴할까요?" onClose={onClose}>
      <p className="text-sm leading-7">기본 정보, 테스트 결과, 저장 목록, 활동 기록이 모두 지워지고 되돌릴 수 없어요.</p>
      <button type="button" className="btn !bg-pink" disabled={busy} onClick={remove}>모두 지우고 탈퇴하기</button>
      <button type="button" className="btn" onClick={onClose}>계속 이용하기</button>
    </Sheet>
  );
}

const day = (t: TestRow) => new Date(t.completed_at).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });

const top = (r: Ranked) => r.top.map(id => r.all.find(x => x.id === id)!.label).join(", ") || r.note;
/** 영역마다 결과 화면에 나온 말을 그대로 견준다. */
const AREA_TEXT: [string, (r: Result) => string][] = [
  ["흥미", r => top(r.interest)],
  ["강점", r => top(r.strength)],
  ["가치관", r => r.values.map(v => v.label).join(", ")],
  ["학습 환경", r => r.env.map(e => e.label === "둘 다" ? `${e.left}·${e.right} 둘 다` : e.label).join(", ")],
  ["탐색 성향", r => r.explore.state],
];

/** 가장 최근 결과와 예전 결과 하나를 나란히 본다. tests 는 최근 것이 먼저다. */
function Changes({ tests }: { tests: TestRow[] }) {
  const [now, ...past] = tests;
  const [id, setId] = useState(past[0].id);
  const before = past.find(t => t.id === id) ?? past[0];
  // 같은 날 두 번 본 결과는 시각까지 보여야 구별된다.
  const name = (t: TestRow) => tests.filter(x => day(x) === day(t)).length > 1
    ? `${day(t)} ${new Date(t.completed_at).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" })}`
    : day(t);

  return (
    <>
      <H2>지난 결과와 비교</H2>
      {past.length > 1 && (
        <label className="flex flex-col gap-1 text-xs">
          견줄 지난 결과
          <select value={before.id} onChange={e => setId(Number(e.target.value))} className="card min-h-12 w-full px-3 text-base">
            {past.map(t => <option key={t.id} value={t.id}>{name(t)}</option>)}
          </select>
        </label>
      )}
      <Win title={`${name(before)} → 최근`} tone="blue">
        <dl className="px-4 py-1">
          {AREA_TEXT.map(([label, read]) => {
            const a = read(before.result), b = read(now.result);
            return (
              <div key={label} className="border-b-2 border-dashed border-[#a9d0f5] py-3 text-[13px] leading-6 last:border-0">
                <dt className="jua">{label}{a !== b && <span className="tag tag-pink ml-2">달라졌어요</span>}</dt>
                {a === b ? <dd>{b}</dd> : <><dd className="opacity-75">지난번: {a}</dd><dd>이번: {b}</dd></>}
              </div>
            );
          })}
        </dl>
      </Win>
      <p className="text-xs leading-5">달라진 것은 자연스러운 일이에요. 요즘의 나를 살펴보는 데 참고해 주세요.</p>
    </>
  );
}

export default function My() {
  const { profile, role, saved, tests, recent = [], careers, programs } = useStore().data!;
  const [params, setParams] = useSearchParams();
  const tab = TABS.find(t => t[0] === params.get("tab"))?.[0] ?? "careers";
  const [leaving, setLeaving] = useState(false);

  return (
    <Screen tab="/my">
      <section className="win">
        <div className="win-bar bar-blue"><h1 className="jua text-sm">마이</h1></div>
        <div className="flex items-center gap-3 p-4">
          <Friend name="cloud" height={76} />
          <div className="flex-1">
            <p className="title text-[32px]">{profile.name || "친구"} 님</p>
            <p className="text-xs">{profile.grade} · {profile.fields.join(", ") || "관심 분야 미선택"}</p>
          </div>
          <Link to="/profile" className="chip !px-3">고치기</Link>
        </div>
      </section>

      {role === "admin" && <Row to="/admin" title="관리자" sub="프로그램 등록과 고치기, 다시 확인할 자료" />}

      <H2>저장 목록</H2>
      <div className="grid grid-cols-2 gap-2">
        {TABS.map(([k, label]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setParams({ tab: k }, { replace: true, preventScrollReset: true })} className="pick jua justify-center !px-1">{label} {saved[k].length}</button>)}
      </div>
      {!saved[tab].length && (
        <div className="card flex flex-col items-center gap-3 p-5 text-center">
          <p className="text-sm">아직 저장한 것이 없어요. 하트를 누르면 여기에 모여요.</p>
          <Link to={tab === "careers" ? "/careers" : "/programs"} className="chip">둘러보기</Link>
        </div>
      )}
      {tab === "careers" && saved.careers.map(id => careers.find(c => c.id === id)).map(c => c && <Row key={c.id} to={`/careers/${c.id}`} icon={c.icon} title={c.name} sub={c.summary} />)}
      {tab === "programs" && saved.programs.map(id => programs.find(p => p.id === id)).map(p => p && <ProgramCard key={p.id} program={p} />)}

      {recent.length > 0 && <H2>최근에 본 것</H2>}
      {recent.map(({ type, id }) => {
        const x = { careers, programs }[type].find(i => i.id === id);
        return x && <Row key={type + id} to={`/${type}/${id}`} icon={x.icon} title={x.name} sub={TABS.find(t => t[0] === type)![1]} />;
      })}

      <H2>지난 테스트 결과</H2>
      {!tests.length && <p className="card p-4 text-sm">아직 마친 테스트가 없어요. <Link to="/test" className="underline">나 알아보기</Link></p>}
      {tests.map(t => <Row key={t.id} to={`/result/${t.id}`} title={day(t)} sub={t.result.headline} />)}

      {tests.length > 1 && <Changes tests={tests} />}

      <div className="mt-4 flex justify-center gap-6 text-xs">
        <button type="button" className="min-h-11 underline" onClick={logout}>로그아웃</button>
        <button type="button" className="min-h-11 underline" onClick={() => setLeaving(true)}>탈퇴하기</button>
      </div>
      {leaving && <Leave onClose={() => setLeaving(false)} />}
    </Screen>
  );
}
