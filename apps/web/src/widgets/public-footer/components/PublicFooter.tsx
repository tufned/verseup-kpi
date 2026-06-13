import { m } from "~/paraglide/messages";
import { Logo } from "~/shared/ui/components/logo";

export function PublicFooter() {
  return (
    <footer className="flex items-center justify-center py-8">
      <div className="flex items-center gap-2 text-sm font-medium text-primary/50">
        <span>{m.profile_powered_by()}</span>
        <Logo link className="h-5 opacity-50 transition-opacity duration-200 hover:opacity-90" />
      </div>
    </footer>
  );
}
