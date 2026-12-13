import { createBrowserRouter } from 'react-router';
import { Crash, NotFound } from '../screens/ErrorPages';
import { AppShell, FullScreen, FullScreenWide } from './AppShell';
import Welcome from '../screens/Welcome';
import EditProfile from '../screens/EditProfile';
import BoardSettings from '../screens/BoardSettings';
import AccessSettings from '../screens/AccessSettings';
import GameHistory from '../screens/GameHistory';
import YourLevel from '../screens/YourLevel';
import RatingImport from '../screens/RatingImport';
import PlacementCheck from '../screens/PlacementCheck';
import Today from '../screens/Today';
import Learn from '../screens/Learn';
import Train from '../screens/Train';
import Play from '../screens/Play';
import Me from '../screens/Me';
import Ratings from '../screens/Ratings';
import Insights from '../screens/Insights';
import Studies from '../screens/Studies';
import Leaderboard from '../screens/Leaderboard';
import Clubs from '../screens/Clubs';
import Club from '../screens/Club';
import MyGames from '../screens/MyGames';
import Races from '../screens/Races';
import SheruSheet from '../screens/SheruSheet';
import Lesson from '../screens/Lesson';
import LessonComplete from '../screens/LessonComplete';
import PuzzleMode from '../screens/PuzzleMode';
import BoardEditor from '../screens/BoardEditor';
import Endgames from '../screens/Endgames';
import EndgameDrill from '../screens/EndgameDrill';
import DailyPuzzle from '../screens/DailyPuzzle';
import MissedPuzzles from '../screens/MissedPuzzles';
import Review from '../screens/Review';
import MiniGame from '../screens/MiniGame';
import Privacy from '../screens/Privacy';
import Updates from '../screens/Updates';
import WhatIsChess from '../screens/WhatIsChess';
import { ConceptIndex, Imbalances, StudyPlan } from '../screens/Guides';
import Credits from '../screens/Credits';
import ThemeLevels from '../screens/ThemeLevels';
import PuzzlePlay from '../screens/PuzzlePlay';
import LevelPractice from '../screens/LevelPractice';
import PlayFriend from '../screens/PlayFriend';
import Friends from '../screens/Friends';
import PlayOnline from '../screens/PlayOnline';
import LiveGame from '../screens/LiveGame';
import BotGame from '../screens/BotGame';
import Analysis from '../screens/Analysis';
import GameReview from '../screens/GameReview';
import UnitTest from '../screens/UnitTest';
import Openings from '../screens/Openings';
import OpeningDetail from '../screens/OpeningDetail';
import OpeningTrainer from '../screens/OpeningTrainer';

export const router = createBrowserRouter([
  {
    Component: AppShell,
    ErrorBoundary: Crash,
    children: [
      { index: true, Component: Today },
      { path: 'learn', Component: Learn },
      { path: 'train', Component: Train },
      { path: 'play', Component: Play },
      { path: 'me', Component: Me },
    ],
  },
  {
    Component: FullScreen,
    children: [
      { path: 'welcome', Component: Welcome },
      { path: 'me/profile', Component: EditProfile },
      { path: 'me/board', Component: BoardSettings },
      { path: 'me/access', Component: AccessSettings },
      { path: 'me/ratings', Component: Ratings },
      { path: 'me/insights', Component: Insights },
      { path: 'play/history', Component: GameHistory },
      { path: 'start', Component: YourLevel },
      { path: 'start/import/:site', Component: RatingImport },
      { path: 'start/check', Component: PlacementCheck },
      { path: 'lesson/:lessonId', Component: Lesson },
      { path: 'lesson/:lessonId/done', Component: LessonComplete },
      { path: 'unit/:unitId/test', Component: UnitTest },
      { path: 'train/puzzle', Component: DailyPuzzle },
      { path: 'train/mode/:mode', Component: PuzzleMode },
      { path: 'train/editor', Component: BoardEditor },
      { path: 'train/endgames', Component: Endgames },
      { path: 'train/endgames/:id', Component: EndgameDrill },
      { path: 'train/missed', Component: MissedPuzzles },
      { path: 'train/review', Component: Review },
      { path: 'play/mini/:kind?', Component: MiniGame },
      { path: 'privacy', Component: Privacy },
      { path: 'updates', Component: Updates },
      { path: 'what-is-chess', Component: WhatIsChess },
      { path: 'concepts', Component: ConceptIndex },
      { path: 'study-plan', Component: StudyPlan },
      { path: 'imbalances', Component: Imbalances },
      { path: 'sheru', Component: SheruSheet },
      { path: 'credits', Component: Credits },
      { path: 'train/level/:level', Component: LevelPractice },
      { path: 'train/openings/drill', Component: OpeningTrainer },
      { path: 'train/:theme', Component: ThemeLevels },
      { path: 'train/:theme/:level', Component: PuzzlePlay },
    ],
  },
  {
    Component: FullScreenWide,
    children: [
      { path: 'train/openings', Component: Openings },
      { path: 'train/openings/:famId', Component: OpeningDetail },
      { path: 'play/game', Component: BotGame },
      { path: 'play/friend', Component: PlayFriend },
      { path: 'play/leaderboard', Component: Leaderboard },
      { path: 'play/clubs', Component: Clubs },
      { path: 'play/games', Component: MyGames },
      { path: 'play/races', Component: Races },
      { path: 'play/clubs/:id', Component: Club },
      { path: 'play/friends', Component: Friends },
      { path: 'play/online', Component: PlayOnline },
      { path: 'g/:id', Component: LiveGame },
      { path: 'play/review', Component: GameReview },
      { path: 'train/analysis', Component: Analysis },
      { path: 'train/studies', Component: Studies },
      { path: '*', Component: NotFound },
    ],
  },
]);
