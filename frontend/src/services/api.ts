import axios from 'axios'

const configuredApiHost = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const apiOrigin = /^https?:\/\//i.test(configuredApiHost)
  ? configuredApiHost.replace(/\/$/, '')
  : `https://${configuredApiHost.replace(/\/$/, '')}`;
const API_URL = `${apiOrigin}/api`;

// Define response types for API calls
interface AuthResponse {
  success: boolean;
  pendingApproval?: boolean;
  token?: string;
  user?: {
    _id?: string;
    id?: string;
    firstName: string;
    lastName: string;
    email: string;
    userType: string;
    department?: string;
    hospitalName?: string;
  };
  message?: string;
}

const api = axios.create({
  baseURL: API_URL
});

// Add a request interceptor to include the token in requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('Adding token to request:', config.url);
    } else {
      console.log('No token found for request:', config.url);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const authService = {
  login: async (email: string, password: string, userType: string): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', { email, password, userType });
    return response.data as AuthResponse;
  },
  register: async (userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    userType: string;
    department?: string;
    hospitalId?: string;
    hospitalName?: string;
    otp?: string;
  }): Promise<AuthResponse> => {
    const response = await api.post('/auth/register', userData);
    return response.data as AuthResponse;
  },
  sendRegisterOtp: async (email: string): Promise<{ success: boolean; message: string; devOtp?: string }> => {
    const response = await api.post('/auth/send-register-otp', { email });
    return response.data as { success: boolean; message: string; devOtp?: string };
  },
  sendResetOtp: async (email: string): Promise<{ success: boolean; message: string; devOtp?: string }> => {
    const response = await api.post('/auth/send-reset-otp', { email });
    return response.data as { success: boolean; message: string; devOtp?: string };
  },
  resetPasswordWithOtp: async (data: {
    email: string;
    otp: string;
    newPassword: string;
  }): Promise<{ success: boolean; message: string }> => {
    const response = await api.post('/auth/reset-password-otp', data);
    return response.data as { success: boolean; message: string };
  },
  changePassword: async (data: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ success: boolean; message: string }> => {
    const response = await api.post('/auth/change-password', data);
    return response.data as { success: boolean; message: string };
  },
  getActiveHospitals: async (): Promise<{ success: boolean; hospitals: Array<{ _id: string; name: string; code: string }> }> => {
    const response = await api.get('/auth/hospitals');
    return response.data as { success: boolean; hospitals: Array<{ _id: string; name: string; code: string }> };
  },
  getProfile: async (): Promise<AuthResponse> => {
    const response = await api.get('/auth/profile');
    return response.data as AuthResponse;
  }
};

// Define waste request response types
export interface WasteRequestResponse {
  success: boolean;
  message?: string;
  requestId?: string;
  request?: WasteRequestData;
  requests?: WasteRequestData[];
  count?: number;
}

export type TrackingStage =
  | 'requested'
  | 'accepted'
  | 'en_route'
  | 'picked_up'
  | 'in_transit'
  | 'disposed';

export interface TrackingEvent {
  stage: TrackingStage;
  label: string;
  note?: string;
  timestamp: string | Date;
}

export interface TrackingLocation {
  label?: string;
  lat?: number;
  lng?: number;
  speedKmh?: number;
  heading?: number;
  distanceRemainingKm?: number;
  updatedAt?: string | Date;
}

export interface WasteRequestData {
  _id: string;
  id: string;
  requestId: string;
  wasteType: string;
  quantity: number;
  unit: string;
  department: string;
  urgency: string;
  instructions: string;
  status: string;
  trackingStage?: TrackingStage;
  assignedStaffName?: string;
  vehicleId?: string;
  etaMinutes?: number;
  progressPercent?: number;
  currentLocation?: TrackingLocation;
  trackingHistory?: TrackingEvent[];
  createdAt: Date;
  createdBy?:
    | string
    | {
        _id?: string;
        id?: string;
        firstName?: string;
        lastName?: string;
        email?: string;
        hospitalName?: string;
        department?: string;
      };
  hospitalName?: string;
  createdByName?: string;
  createdByEmail?: string;
  assignedTo?: string;
  completedAt?: Date;
  disposalMethod?: string;
  disposalLocation?: string;
  environmentalImpact?: {
    carbonFootprint?: number;
    costEstimate?: number;
    recyclingPotential?: number;
    ecoScore?: number;
    slaMet?: boolean;
    weightKg?: number;
  };
}

export const wasteRequestService = {
  createRequest: async (requestData: {
    wasteType: string;
    quantity: number;
    unit: string;
    department: string;
    urgency: string;
    instructions: string;
  }): Promise<WasteRequestResponse> => {
    const response = await api.post('/requests/create', requestData);
    return response.data as WasteRequestResponse;
  },
  
  getMyRequests: async (): Promise<WasteRequestResponse> => {
    const response = await api.get('/requests/my-requests');
    return response.data as WasteRequestResponse;
  },

  getHospitalRequests: async (): Promise<WasteRequestResponse> => {
    const response = await api.get('/admin/hospital/requests');
    return response.data as WasteRequestResponse;
  },

  getAllDisposalRequests: async (): Promise<WasteRequestResponse> => {
    const response = await api.get('/admin/disposal/requests');
    return response.data as WasteRequestResponse;
  },
  
  getRequestById: async (id: string): Promise<WasteRequestResponse> => {
    const response = await api.get(`/requests/${id}`);
    return response.data as WasteRequestResponse;
  },
  
  getPendingRequests: async (): Promise<WasteRequestResponse> => {
    const response = await api.get('/requests/pending');
    return response.data as WasteRequestResponse;
  },
  
  assignRequest: async (id: string): Promise<WasteRequestResponse> => {
    const response = await api.put(`/requests/${id}/assign`);
    return response.data as WasteRequestResponse;
  },

  updateTracking: async (
    id: string,
    data: {
      trackingStage: TrackingStage;
      locationLabel?: string;
      etaMinutes?: number;
      progressPercent?: number;
      lat?: number;
      lng?: number;
      speedKmh?: number;
      heading?: number;
      distanceRemainingKm?: number;
      note?: string;
    }
  ): Promise<WasteRequestResponse> => {
    const response = await api.put(`/requests/${id}/tracking`, data);
    return response.data as WasteRequestResponse;
  },

  getTrackingStreamUrl: (id: string): string => {
    const token = localStorage.getItem('token') || '';
    return `${API_URL}/requests/${id}/stream?token=${encodeURIComponent(token)}`;
  },

  completeRequest: async (id: string, data: {
    disposalMethod: string;
    disposalLocation: string;
  }): Promise<WasteRequestResponse> => {
    const response = await api.put(`/requests/${id}/complete`, data);
    return response.data as WasteRequestResponse;
  }
};

export default api;
