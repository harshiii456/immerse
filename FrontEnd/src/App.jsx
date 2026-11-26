import Home from './pages/Home'
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import ProfilePage from './components/ProfilePage';
import SignUpPage from './pages/SignUpPage';
import LoginPage from './pages/LoginPage';
import CreateScene from './pages/CreateScene';
import SceneDetail from './pages/SceneDetail';
import RequestsPage from './pages/RequestsPage';
import SetupProfile from './pages/SetupProfile';
import YourScenes from './pages/YourScenes';
import MessagePage from './pages/MessagePage';
import { isAuthenticated } from "./utils/session";

function ProtectedRoute({ children }) {
  const isLoggedIn = isAuthenticated();

  if (!isLoggedIn) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function App() {
  return (
    <Router>

        <div >
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/setup-profile" element={<SetupProfile />} />
            <Route path="/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/profile/:userId" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/create" element={<ProtectedRoute><CreateScene /></ProtectedRoute>} />
            <Route path="/scene" element={<ProtectedRoute><YourScenes /></ProtectedRoute>} />
            <Route path="/scene/:id" element={<ProtectedRoute><SceneDetail /></ProtectedRoute>} />
            <Route path="/requests" element={<ProtectedRoute><RequestsPage /></ProtectedRoute>} />
            <Route path="/messages" element={<ProtectedRoute><MessagePage /></ProtectedRoute>} />
          </Routes>
        </div>
    </Router>
    
  );
}

export default App
