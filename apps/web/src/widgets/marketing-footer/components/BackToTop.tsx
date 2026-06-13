import { Icon } from "~/shared/ui/components/icon";
import { ArrowUp01Icon } from "@hugeicons/core-free-icons";

export function BackToTop() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <button
      onClick={scrollToTop}
      className="inline-flex items-center gap-2 text-sm text-text-tertiary transition-colors hover:text-primary cursor-pointer"
    >
      Back to top
      <Icon icon={ArrowUp01Icon} size={16} />
    </button>
  );
}
