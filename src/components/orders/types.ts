export type OrderItem = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerMobile?: string;
  status: string;
  estimatedAmount?: string | number;
  totalPaid?: number;
  deliveryDate?: string;
};
