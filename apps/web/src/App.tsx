import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import BranchDetail from './pages/BranchDetail';
import Kredit from './pages/Kredit';
import Dpk from './pages/Dpk';
import Upload from './pages/Upload';
import History from './pages/History';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/cabang/:nama" element={<BranchDetail />} />
            <Route path="/kredit" element={<Kredit />} />
            <Route path="/dpk" element={<Dpk />} />
            <Route path="/upload" element={<Upload />} />
            <Route path="/riwayat" element={<History />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
