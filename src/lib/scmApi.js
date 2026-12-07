import axios from "axios";
import { storage } from "./storage";

const baseURL = `${process.env.REACT_APP_SCM_API_BASE_URL || "http://127.0.0.1:8000"}/api/v1`;

const scmApi = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

scmApi.interceptors.request.use((config) => {
  const token = storage.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

scmApi.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const data = error.response?.data;
    return Promise.reject(data || { message: error.message || "SCM request failed" });
  }
);

export default scmApi;
