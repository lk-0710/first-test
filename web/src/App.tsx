import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { QuestionsPage } from './pages/QuestionsPage';
import { QuestionDetailPage } from './pages/QuestionDetailPage';
import { TeacherPage } from './pages/TeacherPage';
import { TestsPage } from './pages/TestsPage';
import { HelpPage } from './pages/HelpPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/questions" replace />} />
        <Route path="/questions" element={<QuestionsPage />} />
        <Route path="/questions/:code" element={<QuestionDetailPage />} />
        <Route path="/tests" element={<TestsPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/teacher" element={<TeacherPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/questions" replace />} />
    </Routes>
  );
}
