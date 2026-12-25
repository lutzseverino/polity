import { render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { FeedSlot } from "./FeedSlot";

function Visit({ detail = false, saved = false }) {
  return (
    <StrictMode>
      <FeedSlot visible={!detail}>
        <main id="reading">
          <button aria-pressed={saved}>Save motion</button>
        </main>
      </FeedSlot>
      {detail && <main id="reading">Discussion</main>}
    </StrictMode>
  );
}

it("detaches the feed while reading and restores its live controls on Back", () => {
  const view = render(<Visit />);
  const button = screen.getByRole("button");
  view.rerender(<Visit detail saved />);
  expect(document.querySelectorAll("#reading")).toHaveLength(1);
  expect(screen.getByRole("main")).toHaveTextContent("Discussion");
  expect(button.isConnected).toBe(false);
  view.rerender(<Visit saved />);
  expect(screen.getByRole("button")).toBe(button);
  expect(button).toHaveAttribute("aria-pressed", "true");
  button.focus();
  expect(button).toHaveFocus();
});

it("renders the feed inline on the server and hydrates it with one main", () => {
  const container = document.createElement("div");
  container.innerHTML = renderToString(<Visit />);
  expect(container.querySelector("main")).toHaveTextContent("Save motion");
  document.body.append(container);
  render(<Visit />, { container, hydrate: true });
  expect(screen.getByRole("main")).toHaveTextContent("Save motion");
});
