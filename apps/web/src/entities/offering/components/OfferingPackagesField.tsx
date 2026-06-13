import { m } from "~/paraglide/messages";
import { ComboboxMultiple } from "~/shared/ui/components/combobox";
import { cn } from "~/shared/lib/utils/cn";

interface OfferingPackagesFieldProps {
  packageOptions: number[];
  selectedPackages: number[];
  onChange: (packages: number[]) => void;
  label?: string;
  labelClassName?: string;
}

export function OfferingPackagesField({
  packageOptions,
  selectedPackages,
  onChange,
  label = m.common_packages(),
  labelClassName
}: OfferingPackagesFieldProps) {
  const options = packageOptions.map((packageSize) => ({
    value: String(packageSize),
    label: String(packageSize)
  }));

  return (
    <div>
      <p className={cn("mb-3 text-sm font-semibold text-popup-foreground", labelClassName)}>
        {label}
      </p>
      <ComboboxMultiple
        options={options}
        value={selectedPackages.map(String)}
        placeholder={label}
        searchPlaceholder={m.common_package()}
        onChange={(value) => onChange(value.map(Number))}
      />
    </div>
  );
}
