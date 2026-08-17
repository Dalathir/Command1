import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Constructor from './pages/Constructor';
import SearchAgent from './pages/SearchAgent';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="constructor" element={<Constructor />} />
          <Route path="search" element={<SearchAgent />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
