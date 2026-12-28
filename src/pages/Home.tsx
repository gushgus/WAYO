import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useStore } from "../api";
import { Folder, Friend, IconArt } from "../art";
import { AREAS } from "../types";
import { Dots, Win } from "../ui";

const preview = [
  { head: "직접 만들면서 배우는 일에 관심이 높아요", items: ["만들기", "탐구하기", "표현하기"] },
  { head: "도구를 빨리 익히고 직접 해결해요", items: ["다루는 힘", "공감하는 힘", "분석하는 힘"] },
  { head: "이 두 가지를 중요하게 여겨요", items: ["성장", "자율"] },
  { head: "함께, 직접 해보며, 깊게 배우는 쪽이 편해요", items: ["함께 배우기", "실습 먼저", "깊게 파고들기"] },
  { head: "관심은 넓은데 아직 해 볼 기회가 적었어요", items: ["둘러보는 중"] },
];
const steps = [
  { title: "나를 이해하기", text: "질문에 답하면서 좋아하는 것과 잘하는 것, 중요하게 여기는 것을 발견해요.", art: <Friend name="flower" height={104} /> },
  { title: "가능성 보기", text: "나와 이어지는 직업과 전공을 추천 이유와 함께 살펴봐요.", art: <Friend name="cloud" height={104} /> },
  { title: "경험하기", text: "교육 프로그램과 체험 활동에서 직접 해보며 길을 넓혀요.", art: <><IconArt name="rocket" size={60} /><IconArt name="planet" size={60} /><IconArt name="palette" size={52} /></> },
];

export default function Home() {
  const { token } = useStore();
  const [area, setArea] = useState(0);
  const start = token ? "/home" : "/login";
  const move = (d: number) => setArea(a => (a + d + AREAS.length) % AREAS.length);

  return (
    <div className="sky min-h-dvh">
      <header className="mx-auto max-w-[1280px] p-3 md:p-6">
        <div className="flex flex-col gap-3 md:grid md:grid-cols-[104px_1fr] md:gap-x-4">
          <ul className="order-2 grid grid-cols-5 md:order-1 md:flex md:flex-col md:justify-around">
            {AREAS.map((a, i) => (
              <li key={a.id}>
                <a href="#preview" onClick={() => setArea(i)} className="jua flex flex-col items-center gap-1 text-[13px]"><Folder area={a.id} />{a.label}</a>
              </li>
            ))}
          </ul>

          <section className="win order-1 flex flex-col md:order-2">
            <div className="win-bar bar-blue"><span className="jua flex items-center gap-2"><img src="/art/star.svg" alt="" className="size-5" />WAYO</span><Dots /></div>
            <div className="relative flex-1 overflow-hidden bg-[linear-gradient(#8dcaff,#c3e6ff_55%,#d8eef8_70%,#d9f1a6)] md:h-[clamp(500px,48vw,600px)] md:flex-none">
              <div className="dots absolute inset-x-0 top-0 h-3/5 [mask-image:linear-gradient(#000_60%,transparent)]" />
              <svg aria-hidden="true" viewBox="0 0 100 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 hidden h-[34%] w-full md:block"><path d="M0 9Q18 0 40 8T100 5V30H0z" fill="#d6f0a2" /><path d="M0 19Q30 11 62 19T100 17V30H0z" fill="#c9ec93" /></svg>
              <img src="/art/hero-pc.webp" alt="" width={1023} height={870} fetchPriority="high"
                className="absolute right-0 bottom-0 hidden h-full w-auto max-w-[70%] object-cover object-bottom [mask-image:linear-gradient(90deg,transparent,#000_20%)] md:block" />
              <div className="relative z-10 px-5 pt-8 md:px-10 md:pt-[6%]">
                <h1 className="title text-[52px] md:text-[clamp(56px,6vw,82px)]">정해진 답 대신,<br />나만의 길을<br />찾아보세요</h1>
                <p className="mt-4 max-w-[23rem] text-[15px] leading-7">나를 이해하고 다양한 가능성을 만나며 나만의 미래를 만들어 가는 곳이에요.</p>
                <Link to={start} className="btn btn-yellow mt-5 !w-auto max-w-max !px-8">나 알아보기 시작</Link>
              </div>
              <img src="/art/hero-mobile.webp" alt="구름, 꽃, 방울 친구들이 무지개 아래 길에 서 있어요" width={700} height={574} className="-mt-4 block w-full [mask-image:linear-gradient(transparent,#000_14%)] md:hidden" />
            </div>
          </section>
        </div>
        <nav aria-label="시작 메뉴" className="win bar-blue mt-4 flex gap-2 p-2">
          <a href="#how" className="chip !rounded-lg">이용 방법</a>
          <a href="#preview" className="chip !rounded-lg">결과 미리보기</a>
          <Link to={start} className="chip ml-auto !rounded-lg !bg-sun">{token ? "내 홈" : "로그인"}</Link>
        </nav>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 md:px-10">
        <section id="how" className="scroll-mt-4 py-10">
          <h2 className="title mb-5 text-[40px] md:text-5xl">나를 알고, 넓게 보고, 직접 해봐요</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {steps.map((s, i) => (
              <Win key={s.title} title={s.title} tone={i === 1 ? "blue" : "yellow"}>
                <div className="dots relative flex h-40 items-center justify-center gap-4 border-b-2 border-line bg-sky">
                  {s.art}
                </div>
                <p className="p-4 text-sm leading-7">{s.text}</p>
              </Win>
            ))}
          </div>
        </section>

        <section id="preview" className="scroll-mt-4 pb-12">
          <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <h2 className="title text-[40px] md:text-5xl">지금의 나를<br />다섯 가지로 보여줘요</h2>
            <p className="flex items-end gap-3">
              <span className="card !rounded-2xl px-4 py-3 text-[13px]">결과는 판정이 아니라 지금의 나를 보는 참고자료예요</span>
              <Friend name="ghost" height={72} />
            </p>
          </div>
          <Win title="테스트 결과 미리보기" tone="blue">
            <div className="grid gap-4 p-3 md:grid-cols-[180px_1fr] md:p-5">
              <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
                {AREAS.map((a, i) => (
                  <button key={a.id} type="button" aria-pressed={i === area} onClick={() => setArea(i)} className="pick jua !min-h-11 gap-2 !px-3">
                    <Folder area={a.id} size={28} />{a.label}
                  </button>
                ))}
              </div>
              <div className="card min-h-52 p-4 md:p-6">
                <h3 className="jua text-lg">{preview[area].head}</h3>
                <ul className="mt-4 flex flex-col gap-2">
                  {preview[area].items.map((item, i) => (
                    <li key={item} className={`jua rounded-full border-2 border-line px-4 py-2 text-sm ${["bg-sun", "bg-[#fff0ae]", "bg-sky"][i]}`} style={{ width: `${100 - i * 16}%` }}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="bar-blue flex items-center gap-2 border-t-2 border-line p-2">
              <button type="button" aria-label="이전 영역" onClick={() => move(-1)} className="chip !size-11 !p-0"><ChevronLeft size={18} /></button>
              <button type="button" aria-label="다음 영역" onClick={() => move(1)} className="chip !size-11 !p-0"><ChevronRight size={18} /></button>
              <span className="chip ml-auto !rounded-lg">{AREAS[area].label} (예시 결과)</span>
            </div>
          </Win>
        </section>
      </main>

      <section className="border-t-2 border-line bg-[#ffe980]">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center gap-6 px-5 py-10 md:flex-row md:justify-between">
          <div className="self-start md:self-center">
            <h2 className="title text-[40px] md:text-5xl">직업을 정해주지 않아요.<br />스스로 고를 수 있게 도와요.</h2>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Link to={start} className="chip !px-6">나 알아보기 시작</Link>
              {!token && <Link to="/login" className="py-3 text-sm underline">이미 계정이 있어요, 로그인</Link>}
            </div>
          </div>
          <Friend name="friends" height={150} />
        </div>
      </section>
      <footer className="flex flex-col gap-1 bg-line px-6 py-5 text-xs text-white md:flex-row md:justify-between">
        <span className="jua text-sm">WAYO</span>
        <span>나를 이해하고, 새로운 가능성을 경험하고, 나만의 미래를 만들어 가는 것</span>
      </footer>
    </div>
  );
}
