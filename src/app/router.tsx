import type { ComponentType } from 'react';
import { createBrowserRouter, redirect } from 'react-router';
import { Crash, NotFound } from '../screens/ErrorPages';
import { Desk, Settings } from './Frames';
import { AppShell, Boot, FirstMinute, Inner, InnerWide, Root } from './AppShell';
import Today from '../screens/Today';
import Learn from '../screens/Learn';
import Train from '../screens/Train';
import Analyze from '../screens/Analyze';
import Play from '../screens/Play';
import Me from '../screens/Me';
import { loadPart, type TextPart } from '../i18n';

/** A route whose screen is fetched the first time it is opened, so the first load carries only what Today needs. */
const page = (load: () => Promise<Record<string, unknown>>, name = 'default') => ({
  lazy: async () => ({ Component: (await load())[name] as ComponentType }),
});
/** The same for a screen whose wording is not in the first load either: both are fetched together. */
const worded = (part: TextPart, load: () => Promise<Record<string, unknown>>) => page(async () => (await Promise.all([load(), loadPart(part)]))[0]);

export const router = createBrowserRouter([{ Component: Root, HydrateFallback: Boot, ErrorBoundary: Crash, children: [
  {
    Component: AppShell,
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
    Component: FirstMinute,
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
    Component: Inner,
    children: [
      { Component: Settings, children: [
        { path: 'me/board', ...page(() => import('../screens/BoardSettings')) },
        { path: 'me/access', ...page(() => import('../screens/AccessSettings')) },
        { path: 'me/play', ...page(() => import('../screens/GameplaySettings')) },
        { path: 'me/display', ...page(() => import('../screens/DisplaySettings')) },
        { path: 'me/language', ...page(() => import('../screens/LanguageSettings')) },
        { path: 'me/data', ...page(() => import('../screens/DataSettings')) },
        { path: 'me/account', ...page(() => import('../screens/AccountSettings')) },
        { path: 'me/privacy', ...page(() => import('../screens/PrivacySettings')) },
        { path: 'me/chat', ...page(() => import('../screens/ChatSettings')) },
        { path: 'donate', ...page(() => import('../screens/Donate')) },
      ] },
      { Component: Desk, children: [
        { path: 'play/history', ...page(() => import('../screens/GameHistory')) },
        { path: 'play/games', ...page(() => import('../screens/MyGames')) },
        { path: 'play/races', ...page(() => import('../screens/Races')) },
        { path: 'u/:name', ...page(() => import('../screens/Player')) },
        { path: 'play/friend', ...page(() => import('../screens/PlayFriend')) },
        { path: 'play/leaderboard', ...page(() => import('../screens/Leaderboard')) },
        { path: 'play/online', ...page(() => import('../screens/PlayOnline')) },
        { path: 'analyze/mistakes', ...page(() => import('../screens/Mistakes')) },
        { path: 'analyze/win', ...page(() => import('../screens/ReplayWin')) },
        { path: 'train/studies', ...page(() => import('../screens/Studies')) },
        { path: 'play/import', ...page(() => import('../screens/ImportGames')) },
        { path: 'train/clock', ...page(() => import('../screens/ClockTrainer')) },
        { path: 'train/:theme', ...page(() => import('../screens/ThemeLevels')) },
        { path: 'train/puzzle', ...page(() => import('../screens/DailyPuzzle')) },
        { path: 'train/daily', ...page(() => import('../screens/DailyArchive')) },
        { path: 'train/custom', ...page(() => import('../screens/CustomPuzzles')) },
        { path: 'train/solo', ...page(() => import('../screens/SoloChess')) },
        { path: 'train/vision', ...page(() => import('../screens/BoardVision')) },
        { path: 'train/calculation', ...page(() => import('../screens/Calculation')) },
        { path: 'train/woodpecker', ...page(() => import('../screens/Woodpecker')) },
        { path: 'train/endgames/:id', ...worded('endgame', () => import('../screens/EndgameDrill')) },
        { path: 'train/missed', ...page(() => import('../screens/MissedPuzzles')) },
        { path: 'train/review', ...page(() => import('../screens/Review')) },
        { path: 'train/level/:level', ...page(() => import('../screens/LevelPractice')) },
        { path: 'train/openings/drill', ...page(() => import('../screens/OpeningTrainer')) },
        { path: 'train/openings/:famId/tactics', ...page(() => import('../screens/OpeningTactics')) },
        { path: 'train/:theme/learn', ...page(() => import('../screens/ThemeLesson')) },
        { path: 'train/:theme/:level', ...page(() => import('../screens/PuzzlePlay')) },
        { path: 'unit/:unitId/test', ...worded('lesson', () => import('../screens/UnitTest')) },
          { path: 'lesson/:lessonId/done', ...page(() => import('../screens/LessonComplete')) },
        { path: 'train/mode/:mode', ...page(() => import('../screens/PuzzleMode')) },
      ] },
      { path: 'play/clubs/:id', ...page(() => import('../screens/Club')) },
      { path: 'search', ...page(() => import('../screens/Search')) },
      { path: 'me/recap', ...page(() => import('../screens/Recap')) },
      { path: 'me/profile', ...page(() => import('../screens/EditProfile')) },
      { path: 'me/stamps', ...page(() => import('../screens/Stamps')) },
      { path: 'me/skills', loader: () => redirect('/learn?tab=report') },
      { path: 'fair-play', ...page(() => import('../screens/FairPlay')) },
      { path: 'heritage', ...page(() => import('../screens/Heritage')) },
      { path: 'me/ratings', ...page(() => import('../screens/Ratings')) },
      { path: 'me/insights', loader: () => redirect('/me/ratings') },
      { path: 'me/path', ...page(() => import('../screens/PathLadder')) },
      { path: 'me/path/exam', ...page(() => import('../screens/StageExam')) },
      { path: 'me/week', ...page(() => import('../screens/WeeklyReport')) },
      { path: 'me/plan', ...page(() => import('../screens/WeeklyPlan')) },
      { path: 'me/streak', ...page(() => import('../screens/StreakSheet')) },
      { path: 'privacy', ...page(() => import('../screens/Privacy')) },
      { path: 'updates', ...page(() => import('../screens/Updates')) },
      { path: 'concepts', ...page(() => import('../screens/Guides'), 'ConceptIndex') },
      { path: 'study-plan', loader: () => redirect('/learn') },
      { path: 'imbalances', ...page(() => import('../screens/Guides'), 'Imbalances') },
      { path: 'credits', ...page(() => import('../screens/Credits')) },
      { path: 'lesson/:lessonId', ...worded('lesson', () => import('../screens/Lesson')) },
      { path: 'train/editor', ...page(() => import('../screens/BoardEditor')) },
      { path: 'play/otb', ...page(() => import('../screens/OverTheBoard')) },
      { path: 'play/mini/:kind?', ...page(() => import('../screens/MiniGame')) },
      { path: 'what-is-chess', ...page(() => import('../screens/WhatIsChess')) },
      { path: 'train/openings/explore', ...page(() => import('../screens/OpeningExplorer')) },
    ],
  },
  {
    Component: InnerWide,
    children: [
      { path: 'train/themes/:cat', ...page(() => import('../screens/ThemeCategory')) },
      { path: 'train/endgames', ...page(() => import('../screens/Endgames')) },
      { path: 'train/openings', ...page(() => import('../screens/Openings')) },
      { path: 'train/openings/mine', ...page(() => import('../screens/Repertoire')) },
      { path: 'train/openings/:famId', ...page(() => import('../screens/OpeningDetail')) },
      { path: '*', Component: NotFound },
      { path: 'analyze/mistakes/drill', ...page(() => import('../screens/MistakeDrill')) },
      { path: 'play/review', ...page(() => import('../screens/GameReview')) },
      { path: 'analyze/classics', ...page(() => import('../screens/Classics')) },
      { path: 'train/analysis', ...page(() => import('../screens/Analysis')) },
      { path: 'play/game', ...page(() => import('../screens/BotGame')) },
      { path: 'g/:id', ...page(() => import('../screens/LiveGame')) },
    ],
  },
] }]);
