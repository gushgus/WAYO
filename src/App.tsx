import { useEffect } from "react";
import {
  Link,
  Navigate,
  Outlet,
  ScrollRestoration,
  useLocation,
} from "react-router";
import { load, useStore } from "./api";
import { ConsentAgain } from "./pages/Auth";
import { Notice, Screen } from "./ui";

export default function App() {
  const { toast } = useStore();
  return (
    <>
      <Outlet />
      <ScrollRestoration />
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4"
      >
        {toast && (
          <span className="jua rounded-full border-2 border-line bg-sun px-5 py-2.5 text-sm">
            {toast}
          </span>
        )}
      </div>
    </>
  );
}

/** 로그인해야 보이는 화면의 틀: 내 정보와 자료를 한 번 읽어 둔다. */
export function Private() {
  const { token, data, error, exit, consent } = useStore();
  const { pathname } = useLocation();
  useEffect(() => {
    if (token && !data && !consent.length) void load();
  }, [token, data, consent]);
  if (!token) return <Navigate to={exit} replace />;
  if (consent.length) return <ConsentAgain types={consent} />;
  if (!data)
    return (
      <Screen plain>
        {error ? (
          <Notice title="불러오지 못했어요">
            <p className="text-sm">{error}</p>
            <button type="button" className="btn btn-yellow" onClick={load}>
              다시 시도
            </button>
          </Notice>
        ) : (
          <p role="status" className="jua mt-24 text-center">
            불러오는 중…
          </p>
        )}
      </Screen>
    );
  if (!data.profile.grade && pathname !== "/profile")
    return <Navigate to="/profile" replace />;
  return <Outlet />;
}

export const NotFound = () => (
  <Screen plain>
    <Notice title="여기는 길이 없어요">
      <p className="text-sm">주소가 바뀌었거나 없는 화면이에요.</p>
      <Link to="/" className="btn btn-yellow">
        처음으로
      </Link>
    </Notice>
  </Screen>
);
