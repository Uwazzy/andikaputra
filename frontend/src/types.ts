export interface AdminUser {
  adminId: number;
  username: string;
  email: string;
  fullName: string;
  role: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  shop_count?: number;
}

export interface District {
  id: number;
  name: string;
  center_lat: number;
  center_lng: number;
  shop_count?: number;
}

export interface Facility {
  id: number;
  name: string;
  slug: string;
  description: string;
  shop_count?: number;
}

export interface Barbershop {
  id: number;
  category_id: number;
  district_id: number;
  name: string;
  owner_name: string;
  description: string;
  address: string;
  subdistrict: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  open_hour_num: number;
  close_hour_num: number;
  phone_whatsapp: string;
  instagram: string;
  haircut_styles: string;
  price_min: number;
  price_max: number;
  is_active: number;
  is_recommended: number;
  is_verified_location: number;
  data_source_note: string;
  created_at: string;
  updated_at: string;
  category_name: string;
  category_slug: string;
  district_name: string;
  cover_image: string | null;
  service_count: number;
  review_count: number;
  avg_rating: number | null;
  facilities: string;
  facility_ids: string;
}

export interface ServiceItem {
  id: number;
  barbershop_id: number;
  barbershop_name?: string;
  barbershop_address?: string;
  district_name?: string;
  name: string;
  service_category: string;
  duration_minutes: number;
  price: number;
  description: string;
  is_available: number;
  is_signature: number;
  created_at: string;
}

export interface PhotoItem {
  id: number;
  barbershop_id: number;
  barbershop_name?: string;
  image_url: string;
  caption: string;
  photo_type: string;
  hairstyle_name: string;
  is_cover: number;
  created_at: string;
}

export interface ReviewItem {
  id: number;
  barbershop_id: number;
  barbershop_name?: string;
  reviewer_name: string;
  rating: number;
  service_quality_rating: number;
  favorite_service: string;
  comment: string;
  created_at: string;
}

export interface BarbershopDetail extends Barbershop {
  services: ServiceItem[];
  facility_items: Facility[];
  photos: PhotoItem[];
  reviews: ReviewItem[];
}

export interface PublicStats {
  barbershopsTotal: number;
  servicesTotal: number;
  districtsCovered: number;
  reviewsTotal: number;
}

export interface AdminDashboardData {
  summary: {
    totalBarbershops: number;
    activeBarbershops: number;
    recommendedBarbershops: number;
    verifiedLocations: number;
    totalServices: number;
    totalFacilities: number;
    totalPhotos: number;
    totalReviews: number;
    avgRating: number | null;
  };
  byDistrict: Array<{ id: number; name: string; count: number }>;
  byCategory: Array<{ id: number; name: string; count: number }>;
  recentReviews: ReviewItem[];
}
