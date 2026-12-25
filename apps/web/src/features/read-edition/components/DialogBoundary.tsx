import { Component, type ReactNode } from "react";

// Leave the reading session and all unsent writing mounted if a portal fails.
// Dismissing the failed entry gives the next attempt a fresh boundary.
export class DialogBoundary extends Component<{
  children: ReactNode;
  onFailure: () => void;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
