"use client";

import {
  Alert02Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
  Loading03Icon
} from "@hugeicons/core-free-icons";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { Icon } from "~/shared/ui/components/icon";

const ICON_SIZE = 25;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      icons={{
        success: (
          <Icon icon={CheckmarkCircle02Icon} size={ICON_SIZE} color="var(--toast-success)" />
        ),
        info: <Icon icon={InformationCircleIcon} size={ICON_SIZE} color="var(--toast-info)" />,
        warning: <Icon icon={Alert02Icon} size={ICON_SIZE} color="var(--toast-warning)" />,
        error: <Icon icon={CancelCircleIcon} size={ICON_SIZE} color="var(--toast-error)" />,
        loading: <Icon icon={Loading03Icon} size={ICON_SIZE} className="animate-spin" />
      }}
      style={
        {
          "--normal-bg": "var(--popup-background)",
          "--normal-text": "var(--popup-foreground)",
          "--normal-border": "var(--popup-muted)",
          "--success-bg": "var(--popup-background)",
          "--success-text": "var(--popup-foreground)",
          "--success-border": "var(--toast-success)",
          "--info-bg": "var(--popup-background)",
          "--info-text": "var(--popup-foreground)",
          "--info-border": "var(--toast-info)",
          "--warning-bg": "var(--popup-background)",
          "--warning-text": "var(--popup-foreground)",
          "--warning-border": "var(--toast-warning)",
          "--error-bg": "var(--popup-background)",
          "--error-text": "var(--popup-foreground)",
          "--error-border": "var(--toast-error)",
          "--border-radius": "22px"
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "!backdrop-blur-xl !corner-superellipse/1.25 !shadow-[0px_2px_10px_0px_rgba(20,20,20,0.08)] !gap-3 w-fit!",
          description: "!text-popup-text-muted"
        }
      }}
      {...props}
    />
  );
};

export { Toaster };
