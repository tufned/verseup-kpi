import { Icon } from "~/shared/ui/components/icon";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi
} from "~/shared/ui/components/carousel";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";
import { motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState, type ButtonHTMLAttributes } from "react";
import { AccentHeadline } from "~/shared/ui/components/accent-headline";
import { getHowItWorksEyebrow, getHowItWorksHeadline, getHowItWorksSteps } from "../constants";

type Steps = ReturnType<typeof getHowItWorksSteps>;

function StepCard({ step, index }: { step: Steps[number]; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1, ease: "easeOut" }}
    >
      <div className="aspect-4/5 max-h-[500px] mx-auto rounded-4xl corner-superellipse/1.5 bg-background-secondary flex items-center justify-center mb-6">
        <img
          src={step.illustration}
          alt={step.title}
          className="h-auto max-h-full w-auto max-w-[85%] rounded-2xl object-contain"
        />
      </div>
      <div className="flex items-center justify-center gap-3 mb-3">
        <span className="inline-flex items-center justify-center min-h-9 min-w-9 rounded-full bg-accent/9 text-lg font-bold text-text-accent">
          {step.number}
        </span>
        <h3 className="text-left text-2xl font-semibold text-primary leading-7">{step.title}</h3>
      </div>
      <p className="text-center text-base max-w-[300px] mx-auto text-text-secondary leading-relaxed">
        {step.description}
      </p>
    </motion.div>
  );
}

function PrevNextButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`flex items-center justify-center size-10 rounded-full bg-glass-background backdrop-blur-lg text-primary/80 transition-all enabled:cursor-pointer disabled:opacity-40 ${className}`}
    >
      <Icon icon={ArrowLeft01Icon} size={28} strokeWidth={2.5} />
    </button>
  );
}

function MobileCarousel({ steps }: { steps: Steps }) {
  const [api, setApi] = useState<CarouselApi>();
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      setCanPrev(api.canScrollPrev());
      setCanNext(api.canScrollNext());
    };
    api.on("select", onSelect);
    api.on("reInit", onSelect);
    onSelect();
    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  const scrollPrev = useCallback(() => api?.scrollPrev(), [api]);
  const scrollNext = useCallback(() => api?.scrollNext(), [api]);

  return (
    <div>
      <Carousel
        opts={{
          align: "center",
          duration: 25,
          skipSnaps: true,
          containScroll: "keepSnaps",
          watchDrag: (_api, evt) => evt.type === "touchstart" || !evt.isTrusted
        }}
        plugins={[WheelGesturesPlugin({ forceWheelAxis: "x" })]}
        setApi={setApi}
        className="mx-auto max-w-[100vw]"
      >
        <CarouselContent className="mx-[10vw] md:mx-[13vw] gap-8">
          {steps.map((step, index) => (
            <CarouselItem key={step.number} className="pl-0 basis-[80vw] md:basis-[70vw]">
              <StepCard step={step} index={index} />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      <div className="flex justify-end gap-4 mt-6 pr-6">
        <PrevNextButton onClick={scrollPrev} disabled={!canPrev} aria-label="Previous step" />
        <PrevNextButton
          onClick={scrollNext}
          disabled={!canNext}
          aria-label="Next step"
          className="rotate-180"
        />
      </div>
    </div>
  );
}

export function HowItWorksTabs() {
  const steps = useMemo(() => getHowItWorksSteps(), []);
  return (
    <div>
      <div className="mb-10 text-center md:mb-12">
        <p className="mx-auto mb-5 w-fit rounded-full bg-accent/9 px-4 py-2 text-sm font-semibold text-text-accent">
          {getHowItWorksEyebrow()}
        </p>
        <h2 className="section-headline">
          <AccentHeadline text={getHowItWorksHeadline()} />
        </h2>
      </div>

      <div className="hidden lg:grid grid-cols-3 gap-6 md:gap-8 px-4 sm:px-12 lg:px-16">
        {steps.map((step, index) => (
          <StepCard key={step.number} step={step} index={index} />
        ))}
      </div>

      <div className="lg:hidden">
        <MobileCarousel steps={steps} />
      </div>
    </div>
  );
}
