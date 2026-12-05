import Layout from './components/Layout';
import { ToastProvider } from './components/Toast';
import { useRoute } from './router';
import Dashboard from './pages/Dashboard';
import Departments from './pages/Departments';
import Students from './pages/Students';
import StudentDetail from './pages/StudentDetail';
import Courses from './pages/Courses';
import { EmptyState } from './components/ui';

function Routes() {
  const { path, query } = useRoute();
  const student = path.match(/^\/students\/(\d+)$/);

  if (path === '/') return <Dashboard />;
  if (path === '/departments') return <Departments />;
  if (path === '/students') return <Students initialDept={query.dept} />;
  if (student) return <StudentDetail id={Number(student[1])} />;
  if (path === '/courses') return <Courses />;
  return <EmptyState icon="search" title="Page not found" action={<a className="btn btn-primary" href="#/">Go to dashboard</a>}>That page does not exist.</EmptyState>;
}

export default function App() {
  return (
    <ToastProvider>
      <Layout><Routes /></Layout>
    </ToastProvider>
  );
}
