import type { ComponentType } from 'react';
import { createBrowserRouter } from 'react-router';
import { Crash, NotFound } from '../screens/ErrorPages';
import { AppShell, BoardPage, BoardPageWide, FullScreen, PlayPage, PlayPageWide, Boot, Root, TabPage, TabPageWide } from './AppShell';
import Today from '../screens/Today';
import Learn from '../screens/Learn';
import Train from '../screens/Train';
import Analyze from '../screens/Analyze';
import Play from '../screens/Play';
import Me from '../screens/Me';

/** A route whose screen is fetched the first time it is opened, so the first load carries only what Today needs. */
const page = (load: () => Promise<Record<string, unknown>>, name = 'default') => ({
  lazy: async () => ({ Component: (await load())[name] as ComponentType }),
});

export const router = createBrowserRouter([{ Component: Root, HydrateFallback: Boot, children: [
  {
    Component: AppShell,
    ErrorBoundary: Crash,
    children: [
      { index: true, Component: Today },
      { path: 'learn', Component: Learn },
      { path: 'train', Component: Train },
      { path: 'play', Component: Play },
      // the other two tabs of Play keep the same top bar, so switching does not move the page
      { path: 'play/friends', ...page(() => import('../screens/Friends')) },
      { path: 'play/clubs', ...page(() => import('../screens/Clubs')) },
      { path: 'analyze', Component: Analyze },
      { path: 'me', Component: Me },
    ],
  },
  {
    Component: FullScreen,
    children: [
      { path: 'welcome', ...page(() => import('../screens/Welcome')) },
      { path: 'start', ...page(() => import('../screens/YourLevel')) },
      { path: 'start/import/:site', ...page(() => import('../screens/RatingImport')) },
      { path: 'start/check', ...page(() => import('../screens/PlacementCheck')) },
      { path: 'start/rules', ...page(() => import('../screens/RulesCheck')) },
      { path: 'start/result', ...page(() => import('../screens/PlacementResult')) },
      { path: 'start/plan', ...page(() => import('../screens/YourPlan')) },
    ],
  },
  {
    Component: TabPage,
    children: [
      { path: 'me/profile', ...page(() => import('../screens/EditProfile')) },
      { path: 'me/board', ...page(() => import('../screens/BoardSettings')) },
      { path: 'me/access', ...page(() => import('../screens/AccessSettings')) },
      { path: 'me/display', ...page(() => import('../screens/DisplaySettings')) },
      { path: 'me/language', ...page(() => import('../screens/LanguageSettings')) },
      { path: 'me/data', ...page(() => import('../screens/DataSettings')) },
      { path: 'me/account', ...page(() => import('../screens/AccountSettings')) },
      { path: 'me/privacy', ...page(() => import('../screens/PrivacySettings')) },
      { path: 'me/chat', ...page(() => import('../screens/ChatSettings')) },
      { path: 'me/skills', ...page(() => import('../screens/SkillMap')) },
      { path: 'fair-play', ...page(() => import('../screens/FairPlay')) },
      { path: 'heritage', ...page(() => import('../screens/Heritage')) },
      { path: 'me/ratings', ...page(() => import('../screens/Ratings')) },
      { path: 'me/insights', ...page(() => import('../screens/Insights')) },
      { path: 'play/history', ...page(() => import('../screens/GameHistory')) },
      { path: 'play/games', ...page(() => import('../screens/MyGames')) },
      { path: 'play/races', ...page(() => import('../screens/Races')) },
      { path: 'play/clubs/:id', ...page(() => import('../screens/Club')) },
      { path: 'play/friend', ...page(() => import('../screens/PlayFriend')) },
      { path: 'play/leaderboard', ...page(() => import('../screens/Leaderboard')) },
      { path: 'play/online', ...page(() => import('../screens/PlayOnline')) },
      { path: 'train/studies', ...page(() => import('../screens/Studies')) },
      { path: 'train/endgames', ...page(() => import('../screens/Endgames')) },
      { path: 'play/import', ...page(() => import('../screens/ImportGames')) },
      { path: 'me/path', ...page(() => import('../screens/PathLadder')) },
      { path: 'me/path/exam', ...page(() => import('../screens/StageExam')) },
      { path: 'me/week', ...page(() => import('../screens/WeeklyReport')) },
      { path: 'me/plan', ...page(() => import('../screens/WeeklyPlan')) },
      { path: 'me/streak', ...page(() => import('../screens/StreakSheet')) },
      { path: 'train/clock', ...page(() => import('../screens/ClockTrainer')) },
      { path: 'privacy', ...page(() => import('../screens/Privacy')) },
      { path: 'updates', ...page(() => import('../screens/Updates')) },
      { path: 'concepts', ...page(() => import('../screens/Guides'), 'ConceptIndex') },
      { path: 'study-plan', ...page(() => import('../screens/Guides'), 'StudyPlan') },
      { path: 'imbalances', ...page(() => import('../screens/Guides'), 'Imbalances') },
      { path: 'sheru', ...page(() => import('../screens/SheruSheet')) },
      { path: 'credits', ...page(() => import('../screens/Credits')) },
      { path: 'train/:theme', ...page(() => import('../screens/ThemeLevels')) },
    ],
  },
  {
    Component: BoardPage,
    children: [
      { path: 'lesson/:lessonId', ...page(() => import('../screens/Lesson')) },
      { path: 'lesson/:lessonId/done', ...page(() => import('../screens/LessonComplete')) },
      { path: 'train/puzzle', ...page(() => import('../screens/DailyPuzzle')) },
      { path: 'train/editor', ...page(() => import('../screens/BoardEditor')) },
      { path: 'play/otb', ...page(() => import('../screens/OverTheBoard')) },
      { path: 'train/vision', ...page(() => import('../screens/BoardVision')) },
      { path: 'train/calculation', ...page(() => import('../screens/Calculation')) },
      { path: 'train/woodpecker', ...page(() => import('../screens/Woodpecker')) },
      { path: 'train/endgames/:id', ...page(() => import('../screens/EndgameDrill')) },
      { path: 'train/missed', ...page(() => import('../screens/MissedPuzzles')) },
      { path: 'train/review', ...page(() => import('../screens/Review')) },
      { path: 'play/mini/:kind?', ...page(() => import('../screens/MiniGame')) },
      { path: 'what-is-chess', ...page(() => import('../screens/WhatIsChess')) },
      { path: 'train/level/:level', ...page(() => import('../screens/LevelPractice')) },
      { path: 'train/openings/explore', ...page(() => import('../screens/OpeningExplorer')) },
      { path: 'train/openings/drill', ...page(() => import('../screens/OpeningTrainer')) },
      { path: 'train/:theme/learn', ...page(() => import('../screens/ThemeLesson')) },
      { path: 'train/:theme/:level', ...page(() => import('../screens/PuzzlePlay')) },
    ],
  },
  {
    Component: PlayPage,
    children: [
      { path: 'unit/:unitId/test', ...page(() => import('../screens/UnitTest')) },
      { path: 'train/mode/:mode', ...page(() => import('../screens/PuzzleMode')) },
    ],
  },
  {
    Component: TabPageWide,
    children: [
      { path: 'train/themes/:cat', ...page(() => import('../screens/ThemeCategory')) },
      { path: 'train/openings', ...page(() => import('../screens/Openings')) },
      { path: 'train/openings/mine', ...page(() => import('../screens/Repertoire')) },
      { path: 'train/openings/:famId', ...page(() => import('../screens/OpeningDetail')) },
      { path: '*', Component: NotFound },
    ],
  },
  {
    Component: BoardPageWide,
    children: [
      { path: 'play/review', ...page(() => import('../screens/GameReview')) },
      { path: 'train/analysis', ...page(() => import('../screens/Analysis')) },
    ],
  },
  {
    Component: PlayPageWide,
    children: [
      { path: 'play/game', ...page(() => import('../screens/BotGame')) },
      { path: 'g/:id', ...page(() => import('../screens/LiveGame')) },
    ],
  },
] }]);
