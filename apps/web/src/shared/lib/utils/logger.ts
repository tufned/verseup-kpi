import { toast } from "sonner";
import { getErrorPayload } from "~/shared/lib/http-errors";

interface LoggerOptions {
  isOutputConsole?: boolean;
}

const isBrowser = typeof window !== "undefined";

function extractMessage(value: unknown): string | undefined {
  if (typeof value === "string") return value;

  if (value && typeof value === "object") {
    if ("message" in value && typeof (value as { message: unknown }).message === "string") {
      return (value as { message: string }).message;
    }

    if ("data" in value) {
      return extractMessage((value as { data: unknown }).data);
    }
  }

  return undefined;
}

class Logger {
  error(error: unknown, options: LoggerOptions = { isOutputConsole: true }) {
    const message = extractMessage(getErrorPayload(error)) ?? extractMessage(error);

    if (!message) return;

    if (options.isOutputConsole) console.error(message);

    if (isBrowser) toast.error(message);
  }

  success(data: unknown) {
    if (isBrowser && typeof data === "string") toast.success(data);
  }

  warning(data: unknown, options: LoggerOptions = {}) {
    if (options.isOutputConsole) console.warn(data);
    if (isBrowser && typeof data === "string") toast.warning(data);
  }

  info(data: unknown) {
    if (isBrowser && typeof data === "string") toast.info(data);
  }

  default(data: unknown) {
    if (isBrowser && typeof data === "string") toast(data);
  }
}

const logger = new Logger();

export default logger;
