import React from 'react';

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** Optional key that resets the error boundary whenever its value changes. */
  resetKey?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches unexpected synchronous render errors (for example, malformed macro
 * metadata) and renders a safe static fallback instead of unmounting the UI.
 */
class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="view-mode-container">
          <div className="mermaid-error" role="alert">
            <div className="mermaid-error-title">
              Unable to display Mermaid diagram
            </div>
            <pre className="mermaid-error-details">
              An unexpected error occurred while rendering this macro.
            </pre>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
