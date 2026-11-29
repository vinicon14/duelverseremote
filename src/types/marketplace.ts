export interface MarketplaceProduct {
  id: string;
  name: string;
  description: string | null;
  price_duelcoins: number;
  image_url: string | null;
  category: string;
  product_type: string;
  stock: number | null;
  is_active: boolean;
  seller_id: string | null;
  is_third_party_seller: boolean;
  price_brl?: number | null;
  payment_type?: string;
  is_approved: boolean;
  metadata: any;
  created_at?: string | null;
}

export interface CartItem {
  product: MarketplaceProduct;
  quantity: number;
}

export interface NewProductForm {
  name: string;
  description: string;
  price_duelcoins: number;
  price_brl: number;
  payment_type: string;
  category: string;
  product_type: string;
  stock: number | null;
  image_url: string;
  item_type: string;
}

export const EMPTY_PRODUCT: NewProductForm = {
  name: "",
  description: "",
  price_duelcoins: 0,
  price_brl: 0,
  payment_type: "duelcoins",
  category: "digital_item",
  product_type: "one_time",
  stock: null,
  image_url: "",
  item_type: "",
};
