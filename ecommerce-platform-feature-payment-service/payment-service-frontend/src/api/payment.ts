import axios from 'axios';

const api = axios.create({
    baseURL: '/api/payments', // Proxy configured in vite.config.ts
});

export interface PaymentData {
    order_id: string;
    user_id: string;
    amount: number;
    currency: string;
    payment_method_id: string;
    email: string;
}

export interface PaymentResponse {
    id: number;
    order_id: string;
    user_id: string;
    amount: number;
    currency: string;
    status: string;
    created_at: string;
}

export const createPayment = async (data: PaymentData): Promise<PaymentResponse> => {
    const response = await api.post('/', data);
    return response.data;
};

export const getPaymentStatus = async (id: number): Promise<PaymentResponse> => {
    const response = await api.get(`/${id}`);
    return response.data;
};

export const getUserPayments = async (userId: string): Promise<PaymentResponse[]> => {
    const response = await api.get(`/user/${userId}`);
    return response.data;
};
