import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api, signOut, toast, useStore } from "../api";
import { Friend } from "../art";
import { H2, ProgramCard, Row, Screen, Sheet } from "../ui";

const TABS = [["careers", "진로"], ["courses", "교육 과정"], ["programs", "프로그램"]] as const;

export default function My() {
  const { profile, saved, tests, recent = [], careers, courses, programs } = useStore().data!;
  const [params, setParams] = useSearchParams();
  const tab = TABS.find(t => t[0] === params.get("tab"))?.[0] ?? "careers";
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);

  async function logout() {
    try { await api("/auth/logout", "POST"); } catch { /* 이미 끊긴 로그인도 화면에서는 나간다 */ }
    signOut("/");
  }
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

      <H2>저장 목록</H2>
      <div className="grid grid-cols-3 gap-2">
        {TABS.map(([k, label]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setParams({ tab: k }, { replace: true })} className="pick jua justify-center !px-1">{label} {saved[k].length}</button>)}
      </div>
      {!saved[tab].length && (
        <div className="card flex flex-col items-center gap-3 p-5 text-center">
          <p className="text-sm">아직 저장한 것이 없어요. 하트를 누르면 여기에 모여요.</p>
          <Link to={tab === "careers" ? "/careers" : tab === "courses" ? "/compare" : "/programs"} className="chip">둘러보기</Link>
        </div>
      )}
      {tab === "careers" && saved.careers.map(id => careers.find(c => c.id === id)).map(c => c && <Row key={c.id} to={`/careers/${c.id}`} icon={c.icon} title={c.name} sub={c.summary} />)}
      {tab === "courses" && saved.courses.map(id => courses.find(c => c.id === id)).map(c => c && <Row key={c.id} to={`/courses/${c.id}`} icon={c.icon} title={c.name} sub={`${c.school} · ${c.country}`} />)}
      {tab === "programs" && saved.programs.map(id => programs.find(p => p.id === id)).map(p => p && <ProgramCard key={p.id} program={p} />)}

      {recent.length > 0 && <H2>최근에 본 것</H2>}
      {recent.map(({ type, id }) => {
        const x = { careers, courses, programs }[type].find(i => i.id === id);
        return x && <Row key={type + id} to={`/${type}/${id}`} icon={x.icon} title={x.name} sub={TABS.find(t => t[0] === type)![1]} />;
      })}

      <H2>지난 테스트 결과</H2>
      {!tests.length && <p className="card p-4 text-sm">아직 마친 테스트가 없어요. <Link to="/test" className="underline">나 알아보기</Link></p>}
      {tests.map(t => <Row key={t.id} to={`/result/${t.id}`} title={new Date(t.completed_at).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })} sub={t.result.headline} />)}

      <div className="mt-4 flex justify-center gap-6 text-xs">
        <button type="button" className="min-h-11 underline" onClick={logout}>로그아웃</button>
        <button type="button" className="min-h-11 underline" onClick={() => setLeaving(true)}>탈퇴하기</button>
      </div>
      {leaving && (
        <Sheet title="정말 탈퇴할까요?" onClose={() => setLeaving(false)}>
          <p className="text-sm leading-7">기본 정보, 테스트 결과, 저장 목록, 활동 기록이 모두 지워지고 되돌릴 수 없어요.</p>
          <button type="button" className="btn !bg-pink" disabled={busy} onClick={remove}>모두 지우고 탈퇴하기</button>
          <button type="button" className="btn" onClick={() => setLeaving(false)}>계속 이용하기</button>
        </Sheet>
      )}
    </Screen>
  );
}
