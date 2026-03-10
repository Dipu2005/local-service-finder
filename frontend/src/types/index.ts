export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'provider' | 'admin';
  trustScore: number;
  location?: {
    type: string;
    coordinates: [number, number];
    address: string;
  };
}

export interface Service {
  _id: string;
  name: string;
  category: string;
  description: string;
  basePrice: number;
  price?: number;
  image: string;
  demandMultiplier: number;
  isEmergency: boolean;
  availableProviders?: number;
  providers?: Provider[];
}

export interface Provider {
  _id: string;
  userId: {
    _id: string;
    name: string;
    rating: number;
    trustScore: number;
  };
  services: Array<{
    serviceId: string;
    price: number;
    experience: number;
  }>;
  status: 'available' | 'busy' | 'offline';
  rating: number;
  totalReviews: number;
  completedJobs: number;
  location: {
    type: string;
    coordinates: [number, number];
  };
}

export interface Booking {
  _id: string;
  customerId: string;
  providerId?: Provider;
  serviceId?: Service;
  status: 'pending' | 'confirmed' | 'in-progress' | 'completed' | 'cancelled' | 'emergency';
  scheduledTime: string;
  location: {
    address: string;
    coordinates: [number, number];
  };
  price: {
    base: number;
    demandCharge: number;
    total: number;
  };
  isEmergency: boolean;
  description?: string;
  rating?: {
    score: number;
    review: string;
    createdAt: string;
  };
  createdAt: string;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (userData: any) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  isProvider: boolean;
  isAdmin: boolean;
}