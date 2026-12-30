import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button, Panel } from './primitives';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message || 'An unexpected rendering error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#070B18]">
          <Panel className="max-w-lg w-full p-8 text-center">
            <AlertTriangle className="h-10 w-10 text-amber-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white">Something went wrong on this screen</h2>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">{this.state.errorMessage}</p>
            <div className="mt-6 flex justify-center gap-3">
              <Button onClick={() => this.setState({ hasError: false, errorMessage: '' })}>
                <RotateCcw className="h-4 w-4" />
                Retry view
              </Button>
              <Button variant="secondary" onClick={() => window.location.assign('/app/dashboard')}>
                Back to Dashboard
              </Button>
            </div>
          </Panel>
        </div>
      );
    }
    return this.props.children;
  }
}
