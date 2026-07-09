import { HashRouter, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import Sidebar from "./components/layout/sidebar";
import { ROUTE_BY_LABEL, labelForPath, type MenuLabel } from "./routes/menu-routes";
import { ProvaProvider, useProva } from "./contexts/prova-context";

import DashboardPage from "./pages/DashboardPage";
import CabeceirosPage from "./pages/CabeceirosPage";
import PezeirosPage from "./pages/PezeirosPage";
import DuplasResultadosPage from "./pages/DuplasResultadosPage";
import ProvasPage from "./pages/ProvasPage";

function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { provaId } = useProva();

  const activeLabel = labelForPath(location.pathname);

  function handleNavigate(label: MenuLabel) {
    navigate(ROUTE_BY_LABEL[label]);
  }

  // Sem prova selecionada, só a tela de Provas fica acessível.
  const precisaEscolherProva = !provaId && location.pathname !== "/provas";

  return (
    <div className="min-h-screen bg-white">
      <Sidebar active={activeLabel} onNavigate={handleNavigate} />

      <main className="p-6 lg:ml-58 lg:p-10">
        {precisaEscolherProva ? (
          <Navigate to="/provas" replace />
        ) : (
          <Routes>
            <Route path="/provas" element={<ProvasPage />} />
            <Route path="/" element={<DuplasResultadosPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/cabeceiros" element={<CabeceirosPage />} />
            <Route path="/pezeiros" element={<PezeirosPage />} />
          </Routes>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ProvaProvider>
      <HashRouter>
        <Layout />
      </HashRouter>
    </ProvaProvider>
  );
}
