import axios, {
  AxiosHeaders,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig
} from "axios";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";
import ROUTES from "~/shared/config/app/routes.config";
import { useSessionStore } from "~/features/session/model";
import { API_BASE_URL } from "./http-client";
import { getErrorPayload } from "./http-errors";
import logger from "./utils/logger";

interface AxiosRequestConfigExtended extends AxiosRequestConfig {
  skipAuth?: boolean;
  skipAuthRetry?: boolean;
  skipErrorToast?: boolean;
}

type InternalAxiosRequestConfigExtended = AxiosRequestConfigExtended &
  InternalAxiosRequestConfig & {
    _retry?: boolean;
  };

const NON_RETRYABLE_AUTH_ROUTES: ReadonlySet<string> = new Set([
  API_ROUTES.auth.refresh,
  API_ROUTES.auth.me,
  API_ROUTES.auth.logout
]);

function normalizeRequestUrl(url?: string): string {
  if (!url) {
    return "";
  }

  if (url.startsWith(API_BASE_URL)) {
    return url.slice(API_BASE_URL.length);
  }

  return url;
}

function isNonRetryableAuthRoute(url?: string): boolean {
  const normalizedUrl = normalizeRequestUrl(url).split("?")[0];

  return NON_RETRYABLE_AUTH_ROUTES.has(normalizedUrl);
}

export class ApiClient {
  private readonly axiosInstance: AxiosInstance;
  private refreshPromise: Promise<boolean> | null = null;

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: API_BASE_URL,
      withCredentials: true
    });

    this.axiosInstance.interceptors.request.use(this.requestInterceptor);
    this.axiosInstance.interceptors.response.use(
      this.responseInterceptor,
      this.responseErrorInterceptor
    );
  }

  private requestInterceptor = (config: InternalAxiosRequestConfig) => {
    const accessToken = useSessionStore.getState().accessToken;

    if (
      !accessToken ||
      (config as InternalAxiosRequestConfigExtended).skipAuth ||
      isNonRetryableAuthRoute(config.url)
    ) {
      return config;
    }

    const headers = AxiosHeaders.from(config.headers);
    headers.set("Authorization", `Bearer ${accessToken}`);
    config.headers = headers;

    return config;
  };

  private responseInterceptor = <T>(response: AxiosResponse<T>): T => response.data;

  private responseErrorInterceptor = async (error: unknown) => {
    const errPayload = getErrorPayload(error);
    if (!axios.isAxiosError(error) || !error.response || !error.config) {
      logger.error(errPayload);
      return Promise.reject(errPayload);
    }

    const originalRequest = error.config as InternalAxiosRequestConfigExtended;

    if (error.response.status === 402) {
      if (typeof window !== "undefined" && window.location.pathname !== ROUTES.upgrade) {
        window.location.assign(ROUTES.upgrade);
      }

      if (!originalRequest.skipErrorToast) {
        logger.error(errPayload);
      }
      return Promise.reject(errPayload);
    }

    if (
      error.response.status !== 401 ||
      originalRequest._retry ||
      originalRequest.skipAuthRetry ||
      isNonRetryableAuthRoute(originalRequest.url)
    ) {
      if (!originalRequest.skipErrorToast) {
        logger.error(errPayload);
      }
      return Promise.reject(errPayload);
    }

    originalRequest._retry = true;

    try {
      const refreshed = await this.refreshAccessToken();

      if (!refreshed) {
        if (!originalRequest.skipErrorToast) {
          logger.error(errPayload);
        }
        return Promise.reject(errPayload);
      }

      return this.axiosInstance(originalRequest);
    } catch (refreshError) {
      const refreshErrorPayload = getErrorPayload(refreshError);
      if (!originalRequest.skipErrorToast) {
        logger.error(refreshErrorPayload);
      }
      return Promise.reject(refreshErrorPayload);
    }
  };

  private refreshAccessToken = async (): Promise<boolean> => {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = useSessionStore
      .getState()
      .refreshAccessToken()
      .then((payload) => Boolean(payload))
      .finally(() => {
        this.refreshPromise = null;
      });

    return this.refreshPromise;
  };

  get<T = unknown>(url: string, config?: AxiosRequestConfigExtended): Promise<T> {
    return this.axiosInstance.get<T, T>(url, config);
  }

  post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfigExtended): Promise<T> {
    return this.axiosInstance.post<T, T>(url, data, config);
  }

  put<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfigExtended): Promise<T> {
    return this.axiosInstance.put<T, T>(url, data, config);
  }

  patch<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfigExtended): Promise<T> {
    return this.axiosInstance.patch<T, T>(url, data, config);
  }

  delete<T = unknown>(url: string, config?: AxiosRequestConfigExtended): Promise<T> {
    return this.axiosInstance.delete<T, T>(url, config);
  }
}

const apiClient = new ApiClient();

export default apiClient;
