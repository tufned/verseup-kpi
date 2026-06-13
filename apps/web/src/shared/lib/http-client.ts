import axios from "axios";
import { env } from "~/shared/config/app/env.config";

export const API_BASE_URL = env.API_URL.replace(/\/$/, "");

export function buildApiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export const authHttpClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true
});
