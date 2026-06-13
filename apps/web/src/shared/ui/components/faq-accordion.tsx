import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "~/shared/ui/components/accordion";
import { motion } from "motion/react";

export interface FAQAccordionItem {
  question: string;
  answer: string;
}

interface FAQAccordionProps {
  items: FAQAccordionItem[];
  valuePrefix?: string;
}

const containerVariants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 16,
    filter: "blur(4px)"
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      type: "spring" as const,
      visualDuration: 0.35,
      bounce: 0.2
    }
  }
};

export function FAQAccordion({ items, valuePrefix = "item" }: FAQAccordionProps) {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-50px" }}
    >
      <Accordion type="single" collapsible className="w-full space-y-3">
        {items.map((item, index) => (
          <motion.div key={item.question} variants={itemVariants}>
            <AccordionItem value={`${valuePrefix}-${index}`}>
              <AccordionTrigger>
                <span className="flex-1">{item.question}</span>
              </AccordionTrigger>
              <AccordionContent>{item.answer}</AccordionContent>
            </AccordionItem>
          </motion.div>
        ))}
      </Accordion>
    </motion.div>
  );
}
