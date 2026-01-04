import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  // Explicitly declare props to satisfy strict TypeScript checks if implicit inheritance fails
  public readonly props: Readonly<ErrorBoundaryProps>;

  public state: ErrorBoundaryState = {
    hasError: false,
    error: null
  };

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.props = props;
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
          <div className="bg-slate-900 border border-rose-500/30 rounded-2xl p-8 max-w-md w-full text-center shadow-2xl relative overflow-hidden">
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-5 pointer-events-none">
                <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-rose-500 via-transparent to-transparent" />
            </div>

            <div className="w-16 h-16 bg-rose-500/20 rounded-full flex items-center justify-center mx-auto mb-6 text-rose-500 shadow-lg shadow-rose-900/20 relative z-10">
               <AlertTriangle size={32} />
            </div>
            
            <h2 className="text-xl font-bold text-white mb-2 relative z-10">Application Encountered an Error</h2>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed relative z-10">
              Please don't worry. Your data is likely safe, but the interface encountered an unexpected issue while rendering.
            </p>
            
            <div className="bg-slate-950 rounded-lg p-4 mb-6 text-left overflow-auto max-h-40 border border-slate-800 relative z-10">
               <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Error Details:</p>
               <code className="text-xs text-rose-300 font-mono break-all">
                  {this.state.error?.message || 'Unknown Error'}
               </code>
            </div>

            <div className="flex flex-col gap-3 relative z-10">
                <button
                onClick={() => window.location.reload()}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/40"
                >
                <RefreshCcw size={18} />
                Reload Application
                </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}