export interface Store {
  id: string;
  store_name: string;
  url: string;
}

/** Presente como o convidado vê (sem dados de quem reservou). */
export interface Gift {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  categoryId: string;
  categoryName: string;
  stores: Store[];
  isReserved: boolean;
  isMine: boolean;
  /** Preço estimado em reais; null quando ainda não há estimativa. */
  estimatedPrice: number | null;
}

export interface MyGift {
  reservationId: string;
  productId: string;
  name: string;
  imageUrl: string | null;
  categoryName: string;
  stores: Store[];
}

export interface GuestProfile {
  fullName: string;
  /** Somente dígitos. */
  phone: string;
}

export interface Rsvp {
  status: 'confirmed' | 'canceled';
  companions: string[];
}

export interface EventSettings {
  pixKey: string | null;
  pixQrCodeUrl: string | null;
}

export interface Category {
  id: string;
  name: string;
}

export interface AdminStats {
  totalProducts: number;
  reservedProducts: number;
  confirmedGuests: number;
  totalPeople: number;
}

export interface AdminProduct {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  imageUrl: string | null;
  active: boolean;
  estimatedPrice: number | null;
  stores: { storeName: string; url: string }[];
}

export interface ProductInput {
  id: string | null;
  name: string;
  description: string;
  categoryId: string;
  imageUrl: string | null;
  active: boolean;
  estimatedPrice: number | null;
  stores: { storeName: string; url: string }[];
}

export interface AdminRsvpRow {
  rsvpId: string;
  guestName: string;
  phone: string;
  companions: string[];
  totalPeople: number;
  confirmedAt: string;
}

export interface AdminGiftRow {
  productId: string;
  productName: string;
  categoryName: string;
  active: boolean;
  status: 'available' | 'reserved' | 'hidden';
  reservedByName: string | null;
  reservedByPhone: string | null;
}

export type ReserveResult = 'reserved' | 'already_yours' | 'already_reserved' | 'unavailable' | 'not_found' | 'guest_not_found';
