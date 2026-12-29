import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ApiKeyProvider } from './context/ApiKeyContext.jsx';
import App from './App.jsx';
import './styles/index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <ApiKeyProvider>
          <App />
        </ApiKeyProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>
);
