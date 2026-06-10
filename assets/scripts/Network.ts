import { GlobalData } from './GlobalData';

type HeaderMap = Record<string, string>;

interface ServerResponse<T = any> {
  code: number;
  data: T;
  message?: string;
  msg?: string;
}

interface ToastPlatform {
  showToast?: (options: { title: string; icon?: string; duration?: number }) => void;
  showModal?: (options: { title: string; content: string; showCancel?: boolean }) => void;
}

export class Network {
  private static instance: Network | null = null;

  public timeout = 10000;

  private constructor() {}

  public static getInstance(): Network {
    if (Network.instance === null) {
      Network.instance = new Network();
    }

    return Network.instance;
  }

  public request(method: string, url: string, data?: any, headers?: any): Promise<any> {
    if (this.isOffline()) {
      this.showNetworkError();
      return Promise.reject(new Error('Network unavailable'));
    }

    return new Promise((resolve, reject) => {
      const requestMethod = method.toUpperCase();
      const requestUrl = requestMethod === 'GET' ? this.appendQuery(url, data) : url;
      const xhr = new XMLHttpRequest();

      xhr.open(requestMethod, requestUrl, true);
      xhr.timeout = this.timeout;

      const requestHeaders = this.createHeaders(headers, requestMethod, data);
      Object.keys(requestHeaders).forEach((key) => {
        xhr.setRequestHeader(key, requestHeaders[key]);
      });

      xhr.onreadystatechange = () => {
        if (xhr.readyState !== 4) {
          return;
        }

        if (xhr.status < 200 || xhr.status >= 300) {
          reject(new Error(`HTTP request failed: ${xhr.status}`));
          return;
        }

        const response = this.parseResponse(xhr.responseText);
        if (response.code !== 0) {
          reject(response);
          return;
        }

        resolve(response.data);
      };

      xhr.onerror = () => {
        this.showNetworkError();
        reject(new Error('Network request error'));
      };

      xhr.ontimeout = () => {
        this.showNetworkError();
        reject(new Error('Network request timeout'));
      };

      const body = this.createBody(requestMethod, data);
      xhr.send(body);
    });
  }

  public get(url: string, data?: any, headers?: any): Promise<any> {
    return this.request('GET', url, data, headers);
  }

  public post(url: string, data?: any, headers?: any): Promise<any> {
    return this.request('POST', url, data, headers);
  }

  public put(url: string, data?: any, headers?: any): Promise<any> {
    return this.request('PUT', url, data, headers);
  }

  public delete(url: string, data?: any, headers?: any): Promise<any> {
    return this.request('DELETE', url, data, headers);
  }

  private createHeaders(headers: any, method: string, data?: any): HeaderMap {
    const result: HeaderMap = {
      Accept: 'application/json',
    };

    if (headers && typeof headers === 'object') {
      Object.keys(headers).forEach((key) => {
        result[key] = String(headers[key]);
      });
    }

    const token = GlobalData.getInstance().token;
    if (token && !this.hasHeader(result, 'Authorization')) {
      result.Authorization = `Bearer ${token}`;
    }

    if (method !== 'GET' && data !== undefined && !this.hasHeader(result, 'Content-Type')) {
      result['Content-Type'] = 'application/json';
    }

    return result;
  }

  private hasHeader(headers: HeaderMap, name: string): boolean {
    const target = name.toLowerCase();
    return Object.keys(headers).some((key) => key.toLowerCase() === target);
  }

  private createBody(method: string, data?: any): string | null {
    if (method === 'GET' || data === undefined || data === null) {
      return null;
    }

    if (typeof data === 'string') {
      return data;
    }

    return JSON.stringify(data);
  }

  private appendQuery(url: string, data?: any): string {
    if (!data || typeof data !== 'object') {
      return url;
    }

    const params = Object.keys(data)
      .filter((key) => data[key] !== undefined && data[key] !== null)
      .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(String(data[key]))}`);

    if (params.length === 0) {
      return url;
    }

    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}${params.join('&')}`;
  }

  private parseResponse(responseText: string): ServerResponse {
    if (!responseText) {
      return { code: -1, data: null, message: 'Empty response' };
    }

    try {
      return JSON.parse(responseText) as ServerResponse;
    } catch (error) {
      return {
        code: -1,
        data: null,
        message: `Invalid JSON response: ${(error as Error).message}`,
      };
    }
  }

  private isOffline(): boolean {
    const globalRef = globalThis as { navigator?: { onLine?: boolean } };
    return globalRef.navigator?.onLine === false;
  }

  private showNetworkError(): void {
    const message = 'Network error. Please check your connection and try again.';
    const globalRef = globalThis as {
      wx?: ToastPlatform;
      tt?: ToastPlatform;
      alert?: (message: string) => void;
    };
    const platform = globalRef.wx || globalRef.tt;

    if (platform?.showToast) {
      platform.showToast({ title: message, icon: 'none', duration: 2000 });
      return;
    }

    if (platform?.showModal) {
      platform.showModal({ title: 'Notice', content: message, showCancel: false });
      return;
    }

    if (typeof globalRef.alert === 'function') {
      globalRef.alert(message);
      return;
    }

    console.warn(`[Network] ${message}`);
  }
}
