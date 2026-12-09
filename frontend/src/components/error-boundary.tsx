"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
  onReset?: () => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class StudyOSErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || "Unexpected rendering error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto max-w-lg space-y-4 rounded-2xl border border-[var(--color-destructive)]/40 bg-[var(--color-card)] p-6 shadow-xs"
        >
          <div className="flex items-center gap-3 text-[var(--color-destructive)]">
            <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />
            <h2 className="text-lg font-bold">{this.props.title}</h2>
          </div>
          <p className="text-sm text-[var(--color-muted-foreground)]">{this.props.description}</p>
          <pre className="overflow-x-auto rounded-lg bg-[var(--color-muted)] p-3 font-mono text-xs">
            {this.state.message}
          </pre>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: "" });
              this.props.onReset?.();
            }}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-[var(--color-on-primary)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{this.props.retryLabel}</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
