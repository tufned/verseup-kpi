import { Loader } from "~/shared/ui/components/loader";

export function CheckoutLoading() {
  return (
    <div className="flex items-center justify-center px-6 py-16">
      <Loader size="lg" />
    </div>
  );
}
