// src/lib/api.ts

interface ApiResponse<T = any> {
  success: boolean;
  error?: string;
  data?: T;
}

interface PaymentOrderData {
  buyer_email: string;
  buyer_name: string;
  buyer_phone: string;
  amount: number;
  msisdn?: string;
  currency?: string;
  no_of_items?: number;
  buyer_remarks?: string;
  merchant_remarks?: string;
  payment_method?: string;
}

type NotificationType = 'contact' | 'modification' | 'order';

// Your backend server runs on port 5001. Ensure this is correct and publicly accessible.
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://52.90.61.91:5001/api';

/**
 * Creates a payment order by calling the backend server.
 * @param {object} orderData - The data for the order.
 * @param {string} orderData.buyer_email
 * @param {string} orderData.buyer_name
 * @param {string} orderData.buyer_phone
 * @param {number} orderData.amount
 * @param {string} [orderData.msisdn] - Required for mobile money payments.
 * @param {string} [orderData.currency]
 * @param {number} [orderData.no_of_items]
 * @param {string} [orderData.buyer_remarks]
 * @returns {Promise<ApiResponse>}
 */
export const createPaymentOrder = async (orderData: PaymentOrderData): Promise<ApiResponse> => {
  try {
    // CORRECTED: Pointing to the single, correct endpoint on your backend.
    const response = await fetch(`${API_BASE_URL}/payment/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...orderData,
        currency: 'TZS',
        no_of_items: 1,
        buyer_remarks: 'None',
        merchant_remarks: 'None',
        payment_method: 'mobile'
      }),
    });

    const responseData = await response.json();

    // CORRECTED: Robust error handling. Checks for both network errors (not ok)
    // and application-level errors from your server (`success: false`).
    if (!response.ok || !responseData.success) {
      // Prioritize the detailed error message from the backend if available.
      const errorMessage = responseData.details || responseData.error || `Request failed with status: ${response.status}`;
      throw new Error(errorMessage);
    }

    return {
      success: true,
      data: responseData.data,
    };
  } catch (error) {
    console.error("Error creating payment order:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "An unknown error occurred",
    };
  }
};

/**
 * Sends a notification email via the backend service.
 * @param {'contact' | 'modification' | 'order'} type - The type of notification.
 * @param {any} data - The payload for the notification.
 * @returns {Promise<ApiResponse>}
 */
export const sendEmailNotification = async (type: NotificationType, data: any): Promise<ApiResponse> => {
  const endpointMap: Record<NotificationType, string> = {
    contact: '/notify/contact',
    modification: '/notify/modification',
    order: '/notify/order'
  };

  const endpoint = endpointMap[type];
  if (!endpoint) {
    return { success: false, error: 'Invalid notification type' };
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      // Your backend expects the data to be nested under a 'data' key for notifications.
      body: JSON.stringify({ data }),
    });

    const responseData = await response.json();

    if (!response.ok || !responseData.success) {
      const errorMessage = responseData.message || `Request failed with status: ${response.status}`;
      throw new Error(errorMessage);
    }

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`Error sending ${type} notification:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "An unknown error occurred",
    };
  }
};

// You can add other API functions like checkPaymentStatus here if needed.