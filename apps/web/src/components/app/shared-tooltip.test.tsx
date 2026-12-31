import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@polity/ui/tooltip";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

describe("shared tooltip", () => {
  it.each(["focus", "hover"] as const)(
    "stays open on %s when the rendered trigger has its own id",
    async (interaction) => {
      const user = userEvent.setup();
      render(
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger render={<button id="own-id" type="button" />}>
              Theme
            </TooltipTrigger>
            <TooltipContent>Change the theme</TooltipContent>
          </Tooltip>
        </TooltipProvider>,
      );

      if (interaction === "focus") await user.tab();
      else await user.hover(screen.getByRole("button", { name: "Theme" }));

      // The regression opened the tooltip and closed it on the next tick.
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(screen.getByText("Change the theme")).toHaveAttribute("data-open");
    },
  );
});
