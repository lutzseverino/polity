import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import { expect } from "vitest";
import type userEvent from "@testing-library/user-event";
import { AppProviders } from "@/app/providers/AppProviders";
import { createAppRouter } from "@/app/router";
export function createTestRouter(initialEntry: string) {
  return createAppRouter(
    createMemoryHistory({ initialEntries: [initialEntry] }),
  );
}

export function renderRouter(router: ReturnType<typeof createTestRouter>) {
  return render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

export async function logInAsMina(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "Log in" }));
  await user.click(
    await screen.findByRole("button", { name: "Log in as Mina" }),
  );
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

export async function signUpAsScout(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "Sign up" }));
  await user.type(await screen.findByLabelText("Pen name"), "Scout");
  await user.click(screen.getByRole("button", { name: "Create demo account" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}
