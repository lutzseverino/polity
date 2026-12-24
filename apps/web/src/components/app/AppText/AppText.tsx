import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes, RefCallback } from "react";

import { cn } from "@/lib/utils";

const appTextVariants = cva("", {
  variants: {
    variant: {
      edition: "font-[inherit] text-inherit",
      editionCaption:
        "font-[family-name:var(--sans)] text-[length:var(--edition-caption-size,0.875rem)] leading-[1.42] font-medium text-[color:var(--sub)]",
      editionKicker:
        "font-[family-name:var(--sans)] text-[length:var(--edition-kicker-size,0.75rem)] leading-[1.35] font-[720] tracking-[var(--edition-kicker-tracking,0.075em)] text-[color:var(--accent)] uppercase",
      editionLead:
        "font-[family-name:var(--serif)] text-[length:var(--edition-lead-size,1.375rem)] leading-[1.22] font-[510] italic text-pretty",
      body: "text-sm leading-6",
      caption: "text-xs text-muted-foreground",
      captionStrong: "text-xs font-medium text-muted-foreground",
      contentTitle: "text-pretty text-xl font-semibold",
      eyebrow: "text-sm font-medium text-muted-foreground",
      metric: "text-xl font-semibold",
      pageTitle:
        "text-pretty text-2xl font-semibold tracking-tight sm:text-3xl",
      prose: "text-base leading-7",
      sectionTitle: "text-pretty text-lg font-semibold",
      strong: "text-sm font-medium",
      subsectionTitle: "text-pretty text-base font-semibold",
      supporting: "text-sm leading-6 text-muted-foreground",
    },
  },
  defaultVariants: {
    variant: "body",
  },
});

type TextElement =
  "dd" | "div" | "dt" | "h1" | "h2" | "h3" | "h4" | "p" | "small" | "span";

type AppTextProps = HTMLAttributes<HTMLElement> &
  VariantProps<typeof appTextVariants> &
  Readonly<{
    as?: TextElement;
    ref?: RefCallback<HTMLElement>;
  }>;

export function AppText({
  as: Component = "p",
  className,
  variant,
  ...props
}: AppTextProps) {
  return (
    <Component
      className={cn(appTextVariants({ variant }), className)}
      {...props}
    />
  );
}
