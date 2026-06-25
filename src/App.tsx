
import { HashRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Inventory from './pages/Inventory';
import Billing from './pages/Billing';
import Dashboard from './pages/Dashboard';

import Reports from './pages/Reports';
import Settings from './pages/Settings';

import AllTransactions from './pages/AllTransactions';

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="billing" element={<Billing />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
          <Route path="transactions" element={<AllTransactions />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

export default App;
