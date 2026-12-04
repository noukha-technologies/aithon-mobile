import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Config from "react-native-config";
import NetInfo from "@react-native-community/netinfo";
import Toast from "react-native-toast-message";
import { DeviceEventEmitter } from "react-native";
import { API_ENDPOINTS, PUBLIC_AUTH_ENDPOINTS, TOKEN_KEYS } from "../enums/api.enums";

// Emitted when the refresh token no longer works. The navigator listens and logs the user out.
export const SESSION_EXPIRED_EVENT = "session_expired";

const isPublicAuthUrl = (url?: string) =>
    !!url && PUBLIC_AUTH_ENDPOINTS.some((path) => url.endsWith(path));

// Base URL from ENV
const api = axios.create({
    baseURL: Config.API_URL,
    timeout: 15000,
    headers: {
        "Content-Type": "application/json",
    },
});


/* --------------------------
   Inject Access Token
--------------------------- */
api.interceptors.request.use(async (config) => {
    // Skip Authorization header for login, register and refresh
    if (isPublicAuthUrl(config.url)) {
        return config;
    }

    try {
        const token = await AsyncStorage.getItem(TOKEN_KEYS.ACCESS);

        console.log('[Interceptor] Getting AccessToken from AsyncStorage');
        console.log('[Interceptor] AccessToken:', token ? 'Found' : 'Not found');

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    } catch (e) {
        console.log('[Interceptor] Error getting AccessToken:', e);
    }

    return config;
});

/* --------------------------
   Refresh Token Handling
--------------------------- */
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
    failedQueue.forEach((prom) => {
        if (error) prom.reject(error);
        else prom.resolve(token);
    });

    failedQueue = [];
};

api.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error) => {
        const originalRequest = error.config;

        // Do NOT attempt refresh for login, register, refresh or logout endpoints
        if (isPublicAuthUrl(originalRequest?.url) || originalRequest?.url?.endsWith(API_ENDPOINTS.AUTH.LOGOUT)) {
            return Promise.reject(error);
        }

        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            if (isRefreshing) {
                console.log(`[Refresh Token] Request for ${originalRequest.url} queued while refreshing...`);
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                })
                    .then((token) => {
                        originalRequest.headers.Authorization = "Bearer " + token;
                        return api(originalRequest);
                    })
                    .catch((err) => Promise.reject(err));
            }

            isRefreshing = true;
            console.log("[Refresh Token] Initiating refresh...");

            try {
                const refreshToken = await AsyncStorage.getItem(TOKEN_KEYS.REFRESH);

                if (!refreshToken) {
                    console.log("[Refresh Token] Failed: No refresh token available in storage.");
                    throw new Error("No refresh token available");
                }

                const refreshPath = API_ENDPOINTS.AUTH.REFRESH;

                const refreshResponse = await axios.post(
                    `${Config.API_URL?.replace(/\/+$/, "")}${refreshPath}`,
                    { refresh_token: refreshToken }
                );

                const data = refreshResponse.data?.data || refreshResponse.data;
                const newAccessToken = data.access_token || data.accessToken;
                const newRefreshToken = data.refresh_token || data.refreshToken;

                if (newAccessToken) {
                    console.log("[Refresh Token] Success! New access token obtained.");
                    await AsyncStorage.setItem(TOKEN_KEYS.ACCESS, newAccessToken);
                    // The server rotates refresh tokens, so keep the new one too.
                    if (newRefreshToken) {
                        await AsyncStorage.setItem(TOKEN_KEYS.REFRESH, newRefreshToken);
                    }

                    api.defaults.headers.Authorization = "Bearer " + newAccessToken;

                    processQueue(null, newAccessToken);

                    originalRequest.headers.Authorization =
                        "Bearer " + newAccessToken;

                    return api(originalRequest);
                } else {
                    console.log("[Refresh Token] Failed: No access token in refresh response.");
                    throw new Error("No access token in refresh response");
                }
            } catch (err: any) {
                console.log("[Refresh Token] Failed:", err.message || err);
                processQueue(err, null);
                // Refresh token is missing, expired or cancelled: the user must log in again.
                // Skip this for network errors, so a bad connection does not log the user out.
                if (!err.request || err.response) {
                    await AsyncStorage.multiRemove([TOKEN_KEYS.ACCESS, TOKEN_KEYS.REFRESH]);
                    DeviceEventEmitter.emit(SESSION_EXPIRED_EVENT);
                }
                return Promise.reject(err);
            } finally {
                isRefreshing = false;
            }
        }

        if (!error.response) {
            const state = await NetInfo.fetch();
            if (state.isInternetReachable === false) {
                console.log("[Interceptor] Network Error: Internet not reachable.");
                DeviceEventEmitter.emit('network_error');
                error.message = "No internet connection. Please check your network settings.";
            }
        }

        return Promise.reject(error);
    }
);

export default api;