import { Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard/Dashboard';
import ExerciseLibrary from './pages/ExerciseLibrary/ExerciseLibrary';
import SchedulePage from './pages/Schedule/SchedulePage';
import PainConditionsPage from './pages/PainConditions/PainConditionsPage';
import TeamAdminPage from './pages/TeamAdmin/TeamAdminPage';
import OnboardingPage from './pages/Onboarding/OnboardingPage';
import ProgressPage from './pages/Progress/ProgressPage';
import BadgesPage from './pages/Badges/BadgesPage';
import SettingsPage from './pages/Settings/SettingsPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/exercises" element={<ExerciseLibrary />} />
      <Route path="/schedule" element={<SchedulePage />} />
      <Route path="/pain-conditions" element={<PainConditionsPage />} />
      <Route path="/team" element={<TeamAdminPage />} />
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/progress" element={<ProgressPage />} />
      <Route path="/badges" element={<BadgesPage />} />
      <Route path="/settings" element={<SettingsPage />} />
    </Routes>
  );
}

export default App;
