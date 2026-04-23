export interface Restaurant {
  id: string;
  name: string;
  logoUrl?: string;
  address?: string;
  phone?: string;
  waveNumber?: string;
  orangeMoneyNumber?: string;
  waveQrUrl?: string;
  orangeQrUrl?: string;
  deliveryZones: { name: string; fee: number }[];
  taxRate: number;
  isOpen: boolean;
  ownerId: string;
}

export interface Category {
  id: string;
  name: string;
  restaurantId: string;
  order: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  categoryId: string;
  photoUrl?: string;
  isAvailable: boolean;
  isNew: boolean;
  isSpecial: boolean;
  restaurantId: string;
}

export type OrderStatus = 'pending' | 'payment_signaled' | 'paid' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
export type ServiceType = 'on_site' | 'takeaway' | 'delivery';

export interface Order {
  id: string;
  restaurantId: string;
  items: {
    id: string;
    name: string;
    price: number;
    quantity: number;
  }[];
  total: number;
  status: OrderStatus;
  paymentMethod?: string;
  paymentReference?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  tableNumber?: string;
  serviceType: ServiceType;
  createdAt: any;
  updatedAt: any;
}

export interface Expense {
  id: string;
  restaurantId: string;
  amount: number;
  description: string;
  date: any;
  category: string;
}
