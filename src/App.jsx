import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { FullScreenLoader, RequireAdmin, RequireGuest } from './components/Guards';
import Login from './pages/Login';
import Enter from './pages/Enter';
import { BadgesProvider } from './context/BadgesContext';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Platform = lazy(() => import('./pages/Platform'));
const Users = lazy(() => import('./pages/Users'));
const Requests = lazy(() => import('./pages/Requests'));
const Cards = lazy(() => import('./pages/Cards'));
const Promos = lazy(() => import('./pages/Promos'));
const Channels = lazy(() => import('./pages/Channels'));
const Plans = lazy(() => import('./pages/Plans'));
const BotPlans = lazy(() => import('./pages/BotPlans'));
const Types = lazy(() => import('./pages/Types'));
const Templates = lazy(() => import('./pages/Templates'));
const Chat = lazy(() => import('./pages/Chat'));
const ChatThread = lazy(() => import('./pages/ChatThread'));
const AI = lazy(() => import('./pages/AI'));
const Consents = lazy(() => import('./pages/Consents'));
const Settings = lazy(() => import('./pages/Settings'));

export default function App() {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <Routes>
        <Route path="/enter" element={<Enter />} />
        <Route path="/login" element={<RequireGuest><Login /></RequireGuest>} />
        <Route element={<RequireAdmin><BadgesProvider><Layout /></BadgesProvider></RequireAdmin>}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/platforma" element={<Platform />} />
          <Route path="/foydalanuvchilar" element={<Users />} />
          <Route path="/sorovlar" element={<Requests />} />
          <Route path="/kartalar" element={<Cards />} />
          <Route path="/promokodlar" element={<Promos />} />
          <Route path="/kanallar" element={<Channels />} />
          <Route path="/tariflar" element={<Plans />} />
          <Route path="/bot-tariflar" element={<BotPlans />} />
          <Route path="/turlar" element={<Types />} />
          <Route path="/shablonlar" element={<Templates />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/chat/:uid" element={<ChatThread />} />
          <Route path="/ai" element={<AI />} />
          <Route path="/rozilik" element={<Consents />} />
          <Route path="/sozlamalar" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
