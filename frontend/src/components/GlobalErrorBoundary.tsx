import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class GlobalErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0a0a0f] flex flex-col items-center justify-center p-4">
          <div className="max-w-lg w-full bg-black/40 border border-red-500/20 backdrop-blur-xl p-8 rounded-2xl text-center shadow-2xl animate-in fade-in zoom-in-95 duration-500">
            <div className="inline-flex p-4 rounded-full bg-red-500/10 border border-red-500/20 mb-6">
              <AlertOctagon className="w-12 h-12 text-red-500" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Critical System Failure</h1>
            <p className="text-gray-400 mb-6">
              A fatal error occurred while rendering this module. Our telemetry has captured the stack trace.
            </p>
            {this.state.error && (
              <div className="bg-black/60 border border-white/10 rounded-lg p-4 mb-6 text-left overflow-x-auto">
                <code className="text-xs text-red-400 font-mono break-all">
                  {this.state.error.message}
                </code>
              </div>
            )}
            <Button 
              onClick={this.handleReset} 
              className="w-full bg-red-600 hover:bg-red-500 text-white h-12 font-bold shadow-lg shadow-red-600/30"
            >
              <RotateCcw className="w-4 h-4 mr-2" /> Reboot System
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
