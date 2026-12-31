import { Trans } from "@lingui/react/macro";
import { Dialog, DialogClose, DialogContent } from "@polity/ui/dialog";
import { Drawer, DrawerContent } from "@polity/ui/drawer";
import { useIsMobile } from "@polity/ui/use-mobile";
import { X } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { AppButton } from "@/components/app/AppButton";

type DialogOpenChangeDetails = Parameters<
  NonNullable<ComponentProps<typeof Dialog>["onOpenChange"]>
>[1];
type DrawerOpenChangeDetails = Parameters<
  NonNullable<ComponentProps<typeof Drawer>["onOpenChange"]>
>[1];
// Dialog and Drawer handles are not interchangeable.
type AppDialogProps = Omit<
  ComponentProps<typeof Dialog>,
  "handle" | "onOpenChange"
> & {
  onOpenChange?: (
    open: boolean,
    eventDetails: DialogOpenChangeDetails | DrawerOpenChangeDetails,
  ) => void;
};
type AppDialogContentProps = ComponentProps<typeof DialogContent> &
  ComponentProps<typeof DrawerContent>;

// Root and content must switch primitives in the same commit.
const MobileDialogContext = createContext(false);

function AppDialog({
  defaultOpen = false,
  onOpenChange,
  open,
  ...props
}: AppDialogProps) {
  const isMobile = useIsMobile();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const resolvedOpen = open ?? uncontrolledOpen;
  // A drawer mounted open needs one closed frame for its entrance.
  // Already mounted drawers can accept focus in the opening interaction.
  const [drawerReady, setDrawerReady] = useState(!resolvedOpen);
  useEffect(() => {
    if (drawerReady) return;
    const frame = window.requestAnimationFrame(() => setDrawerReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, [drawerReady]);

  const handleOpenChange: NonNullable<AppDialogProps["onOpenChange"]> = (
    nextOpen,
    eventDetails,
  ) => {
    if (open === undefined) {
      setUncontrolledOpen(nextOpen);
    }
    onOpenChange?.(nextOpen, eventDetails);
  };

  return (
    <MobileDialogContext value={isMobile}>
      {isMobile ? (
        <Drawer
          {...props}
          onOpenChange={handleOpenChange}
          open={drawerReady && resolvedOpen}
          showSwipeHandle
        />
      ) : (
        <Dialog
          {...props}
          onOpenChange={handleOpenChange}
          open={resolvedOpen}
        />
      )}
    </MobileDialogContext>
  );
}

function AppDialogContent({
  children,
  showCloseButton = true,
  ...props
}: AppDialogContentProps) {
  const isMobile = useContext(MobileDialogContext);
  const content = (
    <>
      {children}
      {showCloseButton ? (
        <DialogClose
          render={
            <AppButton
              className="absolute top-3 right-3"
              size="icon-lg"
              variant="ghost"
            />
          }
        >
          <X aria-hidden="true" />
          <span className="sr-only">
            <Trans>Close</Trans>
          </span>
        </DialogClose>
      ) : null}
    </>
  );

  return isMobile ? (
    <DrawerContent {...props}>{content}</DrawerContent>
  ) : (
    <DialogContent showCloseButton={false} {...props}>
      {content}
    </DialogContent>
  );
}

export {
  DialogClose as AppDialogClose,
  DialogDescription as AppDialogDescription,
  DialogFooter as AppDialogFooter,
  DialogHeader as AppDialogHeader,
  DialogTitle as AppDialogTitle,
  DialogTrigger as AppDialogTrigger,
} from "@polity/ui/dialog";
export { AppDialog, AppDialogContent };
