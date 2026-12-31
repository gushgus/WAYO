import type { RouteObject } from "react-router";
import App, { NotFound, Private } from "./App";
import { AdminHome, AdminProgram } from "./pages/Admin";
import { Login, Profile } from "./pages/Auth";
import { CareerDetail, CareerList } from "./pages/Careers";
import { Compare } from "./pages/Compare";
import Dashboard from "./pages/Dashboard";
import Home from "./pages/Home";
import My from "./pages/My";
import { ProgramDetail, ProgramList } from "./pages/Programs";
import Result from "./pages/Result";
import { TestIntro, TestPlay } from "./pages/Test";

// Every page of the app is listed here, and only here. main.tsx builds the router from this
// array and exposes it as window.__baze.routes so the BAZE preview can list the pages.
export const routes: RouteObject[] = [
  {
    element: <App />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/login", element: <Login /> },
      {
        element: <Private />,
        children: [
          { path: "/profile", element: <Profile /> },
          { path: "/home", element: <Dashboard /> },
          { path: "/test", element: <TestIntro /> },
          { path: "/test/play", element: <TestPlay /> },
          { path: "/result/:id?", element: <Result /> },
          { path: "/careers", element: <CareerList /> },
          { path: "/careers/:id", element: <CareerDetail /> },
          { path: "/compare", element: <Compare /> },
          { path: "/programs", element: <ProgramList /> },
          { path: "/programs/:id", element: <ProgramDetail /> },
          { path: "/my", element: <My /> },
          { path: "/admin", element: <AdminHome /> },
          { path: "/admin/programs/new", element: <AdminProgram /> },
          { path: "/admin/programs/:id", element: <AdminProgram /> },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
];
