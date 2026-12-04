import { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { AuthService, DataRepository } from '../application/ports';
import { AppStoreProvider } from './state/AppStore';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { PlanPage } from './pages/PlanPage';
import { TaskFormPage } from './pages/TaskFormPage';
import { RoutinePage } from './pages/RoutinePage';
import { ExercisePage } from './pages/ExercisePage';
import { PastSessionPage } from './pages/PastSessionPage';
import { BudgetPage } from './pages/BudgetPage';
import { BudgetStatsPage } from './pages/BudgetStatsPage';
import { EnvelopePage } from './pages/EnvelopePage';
import { ProgressPage } from './pages/ProgressPage';
import { RoutineSettingsPage } from './pages/RoutineSettingsPage';
import { ExerciseFormPage } from './pages/ExerciseFormPage';
import { SettingsPage } from './pages/SettingsPage';

export function App({ auth, repository, cloud }: { auth: AuthService; repository: DataRepository; cloud: boolean }) {
  const [logged, setLogged] = useState<boolean | null>(null);

  useEffect(() => {
    auth.init().then(setLogged);
  }, [auth]);

  if (logged === null) return <div className="loading">Cargando…</div>;

  if (!logged) {
    return <LoginPage onLogin={async (c) => { const ok = await auth.login(c); if (ok) setLogged(true); return ok; }} />;
  }

  return (
    <AppStoreProvider repository={repository}>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/plan" element={<PlanPage />} />
            <Route path="/plan/nueva" element={<TaskFormPage />} />
            <Route path="/plan/tarea/:id" element={<TaskFormPage />} />
            <Route path="/deporte" element={<RoutinePage />} />
            <Route path="/deporte/progreso" element={<ProgressPage />} />
            <Route path="/deporte/ejercicio/:dayId/:exId" element={<ExercisePage />} />
            <Route path="/deporte/entreno/:sessionId" element={<PastSessionPage />} />
            <Route path="/deporte/entreno/:sessionId/:exId" element={<ExercisePage />} />
            <Route path="/deporte/rutina" element={<RoutineSettingsPage />} />
            <Route path="/deporte/rutina/:dayId/:exId" element={<ExerciseFormPage />} />
            <Route path="/dinero" element={<BudgetPage />} />
            <Route path="/dinero/analisis" element={<BudgetStatsPage />} />
            <Route path="/dinero/sobre/:month/:id" element={<EnvelopePage />} />
            <Route path="/ajustes" element={<SettingsPage cloud={cloud} onLogout={async () => { await auth.logout(); setLogged(false); }} />} />
            <Route path="*" element={<Navigate to="/plan" replace />} />
          </Routes>
        </Layout>
      </HashRouter>
    </AppStoreProvider>
  );
}
