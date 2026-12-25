import { Component, ErrorInfo, ReactNode } from 'react';
import { MMS_LOGO_URL } from '../lib/branding';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unexpected application error:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F5F8] p-4 text-[#0F1E33]">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <img
            src={MMS_LOGO_URL}
            alt="MMS Air Travels"
            className="mx-auto h-14 w-14 rounded-full border border-slate-200 bg-white object-contain p-1"
          />
          <h1 className="mt-4 font-display text-lg font-bold text-[#0B1F3A]">
            Something went wrong
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Please reload the page to continue generating your ticket. Your saved agency details and recent copies remain safe in this browser.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#0B1F3A] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132D52]"
          >
            Reload App
          </button>
        </div>
      </div>
    );
  }
}
