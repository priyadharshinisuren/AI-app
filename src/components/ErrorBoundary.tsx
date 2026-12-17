import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Something went wrong while syncing with ShopOn.';
      if (this.state.message.includes('permission') || this.state.message.includes('PERMISSION_DENIED')) {
        friendlyMessage = 'Please sign in with a verified Google account to complete this action.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] p-6">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 border border-slate-200 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FFF0F6] text-[#FF007A] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#11111F]">ShopOn ran into an issue</h2>
            <p className="text-sm text-slate-600">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl shopon-gradient text-white text-sm font-semibold transition-transform active:scale-[0.98]"
            >
              <RotateCcw className="w-4 h-4" />
              Reload ShopOn
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
