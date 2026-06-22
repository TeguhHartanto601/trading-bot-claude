export type OrderSide = "buy" | "sell";
export type OrderStatus = "pending" | "filled" | "cancelled" | "failed";

export interface TradeRecord {
  id: string;
  symbol: string;
  side: OrderSide;
  quantity: number;
  price: number;
  orderId: string;
  strategy: string;
  timestamp: number;
  status: OrderStatus;
}
