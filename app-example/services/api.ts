// Base API configuration
const API_BASE_URL = 'https://api.example.com/v1';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
}

class ApiService {
  private baseUrl: string;
  private authToken: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  setAuthToken(token: string) {
    this.authToken = token;
  }

  clearAuthToken() {
    this.authToken = null;
  }

  private async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const { method = 'GET', headers = {}, body } = options;

    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    if (this.authToken) {
      requestHeaders.Authorization = `Bearer ${this.authToken}`;
    }

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        method,
        headers: requestHeaders,
        body: body ? JSON.stringify(body) : undefined,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || 'An error occurred',
        };
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }

  // Invoices
  async getInvoices(params?: { page?: number; limit?: number; status?: string }) {
    const queryParams = new URLSearchParams(params as any).toString();
    return this.request(`/invoices${queryParams ? `?${queryParams}` : ''}`);
  }

  async getInvoice(id: string) {
    return this.request(`/invoices/${id}`);
  }

  async createInvoice(data: any) {
    return this.request('/invoices', { method: 'POST', body: data });
  }

  async updateInvoice(id: string, data: any) {
    return this.request(`/invoices/${id}`, { method: 'PUT', body: data });
  }

  async deleteInvoice(id: string) {
    return this.request(`/invoices/${id}`, { method: 'DELETE' });
  }

  // Parties
  async getParties(params?: { type?: 'customer' | 'supplier' }) {
    const queryParams = new URLSearchParams(params as any).toString();
    return this.request(`/parties${queryParams ? `?${queryParams}` : ''}`);
  }

  async getParty(id: string) {
    return this.request(`/parties/${id}`);
  }

  async createParty(data: any) {
    return this.request('/parties', { method: 'POST', body: data });
  }

  async updateParty(id: string, data: any) {
    return this.request(`/parties/${id}`, { method: 'PUT', body: data });
  }

  async deleteParty(id: string) {
    return this.request(`/parties/${id}`, { method: 'DELETE' });
  }

  // Items
  async getItems(params?: { category?: string }) {
    const queryParams = new URLSearchParams(params as any).toString();
    return this.request(`/items${queryParams ? `?${queryParams}` : ''}`);
  }

  async getItem(id: string) {
    return this.request(`/items/${id}`);
  }

  async createItem(data: any) {
    return this.request('/items', { method: 'POST', body: data });
  }

  async updateItem(id: string, data: any) {
    return this.request(`/items/${id}`, { method: 'PUT', body: data });
  }

  async deleteItem(id: string) {
    return this.request(`/items/${id}`, { method: 'DELETE' });
  }

  // Stock
  async getStockMovements(itemId?: string) {
    return this.request(`/stock${itemId ? `?itemId=${itemId}` : ''}`);
  }

  async adjustStock(data: {
    itemId: string;
    type: 'add' | 'remove';
    quantity: number;
    reason?: string;
  }) {
    return this.request('/stock/adjust', { method: 'POST', body: data });
  }

  // Reports
  async getDashboardStats() {
    return this.request('/reports/dashboard');
  }

  async getSalesReport(params: { startDate: string; endDate: string }) {
    const queryParams = new URLSearchParams(params).toString();
    return this.request(`/reports/sales?${queryParams}`);
  }

  async getPurchaseReport(params: { startDate: string; endDate: string }) {
    const queryParams = new URLSearchParams(params).toString();
    return this.request(`/reports/purchases?${queryParams}`);
  }

  async getGSTReport(params: { period: string }) {
    const queryParams = new URLSearchParams(params).toString();
    return this.request(`/reports/gst?${queryParams}`);
  }

  // E-Way Bill
  async getEWayBills(params?: { status?: string }) {
    const queryParams = new URLSearchParams(params as any).toString();
    return this.request(`/eway-bills${queryParams ? `?${queryParams}` : ''}`);
  }

  async generateEWayBill(data: any) {
    return this.request('/eway-bills', { method: 'POST', body: data });
  }

  async cancelEWayBill(id: string, reason: string) {
    return this.request(`/eway-bills/${id}/cancel`, {
      method: 'POST',
      body: { reason },
    });
  }

  // Settings
  async getBusinessSettings() {
    return this.request('/settings/business');
  }

  async updateBusinessSettings(data: any) {
    return this.request('/settings/business', { method: 'PUT', body: data });
  }

  async getInvoiceSettings() {
    return this.request('/settings/invoice');
  }

  async updateInvoiceSettings(data: any) {
    return this.request('/settings/invoice', { method: 'PUT', body: data });
  }
}

export const api = new ApiService(API_BASE_URL);
export default api;