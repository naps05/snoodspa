import { Injectable, inject, signal, isDevMode } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';

const SUPA_URL = 'https://roszrsopupikcxcyiuai.supabase.co';
const SUPA_KEY = 'sb_publishable_61U7vpkpv23ZDJeCzncxAw_RRNWiC-Z';

export interface Service {
  id: string;
  name_en: string;
  name_ar: string;
  duration_mins: number | null;
  price_sar: number;
}

export interface Pack {
  id: string;
  name_en: string;
  tier: string;
  duration_mins: number;
  price_sar: number;
  items: { en: string; ar: string }[];
}

export interface Booking {
  id: string;
  public_token: string;
  guest_name: string;
  phone: string;
  area: string;
  address: string | null;
  map_link: string | null;
  guest_notes: string | null;
  people_count: number;
  preferred_at: string;
  alt_preferred_at: string | null;
  therapist_pref: string;
  status: string;
  final_price_sar: number | null;
  therapist_name: string | null;
  paid: boolean;
  admin_notes: string | null;
  created_at: string;
  services: { name_en: string; name_ar: string; price_sar: number } | null;
  packages: { name_en: string; price_sar: number } | null;
}

export interface BookingStatus {
  status: string;
  preferred_at: string;
  people_count: number;
  final_price_sar: number | null;
  therapist_name: string | null;
  services: { name_en: string; name_ar: string; price_sar: number } | null;
  packages: { name_en: string; price_sar: number } | null;
}

export interface LookupMatch {
  token: string;
  name: string;
  preferred_at: string;
  status: string;
}

export const WA_NUMBER = '966573525073';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = isDevMode() ? 'http://localhost:3000' : 'https://snoodspa.onrender.com';

  /** The service or package a guest picked on the page, e.g. 'service:<id>'. */
  choice = signal('');

  services() {
    return this.http.get<Service[]>(`${this.base}/services`);
  }

  packages() {
    return this.http.get<Pack[]>(`${this.base}/packages`);
  }

  book(body: Record<string, unknown>) {
    return this.http.post<{ received: boolean; token?: string }>(`${this.base}/bookings`, body);
  }

  lookup(body: { name: string; ref?: string; phone?: string }) {
    return this.http.post<{ token?: string; matches?: LookupMatch[] }>(
      `${this.base}/bookings/lookup`,
      body,
    );
  }

  bookingStatus(token: string) {
    return this.http.get<BookingStatus>(`${this.base}/bookings/status/${token}`);
  }

  // Admin
  login(email: string, password: string) {
    return this.http.post<{ access_token: string }>(
      `${SUPA_URL}/auth/v1/token?grant_type=password`,
      { email, password },
      { headers: new HttpHeaders({ apikey: SUPA_KEY }) },
    );
  }

  private auth(token: string) {
    return { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) };
  }

  adminList(token: string) {
    return this.http.get<Booking[]>(`${this.base}/admin/bookings`, this.auth(token));
  }

  adminUpdate(token: string, id: string, body: Record<string, unknown>) {
    return this.http.patch<Booking>(`${this.base}/admin/bookings/${id}`, body, this.auth(token));
  }
}