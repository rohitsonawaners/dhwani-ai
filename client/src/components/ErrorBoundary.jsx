import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Intentionally omit raw error objects that could reference user state
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-boundary-screen" role="alert">
          <h1>Something went wrong</h1>
          <p>
            Dhwani AI hit an unexpected display error. Your API key was not saved anywhere. Reload
            to start fresh.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            Reload Dhwani AI
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}
