import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Booking } from '../api.service';

@Component({
  selector: 'app-root',
  imports: [FormsModule, DatePipe],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class AdminPage {
  private api = inject(ApiService);

  token = signal(sessionStorage.getItem('snood_admin') ?? '');
  email = '';
  password = '';
  loginError = signal('');
  busy = signal(false);

  all = signal<Booking[]>([]);
  filter = signal('all');
  open = signal<Booking | null>(null);
  message = signal('');

  edit = { status: 'new', final_price: '', therapist_name: '', paid: false, admin_notes: '' };

  visible = computed(() =>
    this.filter() === 'all' ? this.all() : this.all().filter((b) => b.status === this.filter()),
  );
  count = (s: string) => this.all().filter((b) => b.status === s).length;

  constructor() {
    if (this.token()) this.load();
  }

  login() {
    this.loginError.set('');
    this.busy.set(true);
    this.api.login(this.email.trim(), this.password).subscribe({
      next: (r) => {
        this.busy.set(false);
        this.password = '';
        sessionStorage.setItem('snood_admin', r.access_token);
        this.token.set(r.access_token);
        this.load();
      },
      error: () => {
        this.busy.set(false);
        this.loginError.set('Wrong email or password.');
      },
    });
  }

  logout(note = '') {
    sessionStorage.removeItem('snood_admin');
    this.token.set('');
    this.all.set([]);
    this.open.set(null);
    this.loginError.set(note);
  }

  load() {
    this.api.adminList(this.token()).subscribe({
      next: (rows) => this.all.set(rows),
      error: (e) => {
        if (e.status === 401 || e.status === 403) this.logout('Please log in again.');
        else this.message.set('Could not load requests.');
      },
    });
  }

  select(b: Booking) {
    this.open.set(b);
    this.message.set('');
    this.edit = {
      status: b.status,
      final_price: b.final_price_sar?.toString() ?? '',
      therapist_name: b.therapist_name ?? '',
      paid: b.paid,
      admin_notes: b.admin_notes ?? '',
    };
  }

  save(status?: string) {
    const b = this.open();
    if (!b) return;
    if (status) this.edit.status = status;
    const body: Record<string, unknown> = {
      status: this.edit.status,
      therapist_name: this.edit.therapist_name,
      paid: this.edit.paid,
      admin_notes: this.edit.admin_notes,
    };
    if (this.edit.final_price !== '') body['final_price_sar'] = Number(this.edit.final_price);

    this.api.adminUpdate(this.token(), b.id, body).subscribe({
      next: (row) => {
        const merged = { ...b, ...row };
        this.all.update((list) => list.map((x) => (x.id === b.id ? merged : x)));
        this.open.set(merged);
        this.message.set('Saved.');
      },
      error: (e) => {
        if (e.status === 401 || e.status === 403) this.logout('Please log in again.');
        else this.message.set('Could not save. Check the values and try again.');
      },
    });
  }

  target(b: Booking) {
    return b.services?.name_en ?? b.packages?.name_en ?? '';
  }

  price(b: Booking) {
    return b.final_price_sar ?? b.services?.price_sar ?? b.packages?.price_sar ?? null;
  }

  pref(p: string) {
    return p === 'female' ? 'Female therapist' : p === 'male' ? 'Male therapist' : 'No preference';
  }

  private intl(phone: string) {
    const d = phone.replace(/\D/g, '');
    if (d.startsWith('966')) return d;
    if (d.startsWith('00')) return d.slice(2);
    if (d.startsWith('0')) return '966' + d.slice(1);
    return d;
  }

  call(b: Booking) {
    return 'tel:+' + this.intl(b.phone);
  }

  wa(b: Booking, kind: 'none' | 'confirm' | 'decline') {
    const when = new Date(b.preferred_at).toLocaleString('en-GB', {
      timeZone: 'Asia/Riyadh', dateStyle: 'medium', timeStyle: 'short',
    });
    const texts = {
      none: `Hello ${b.guest_name}, this is Snood Spa Home Wellness about your booking request.`,
      confirm: `Hello ${b.guest_name}, your Snood Spa booking for ${this.target(b)} on ${when} is confirmed. We look forward to seeing you!`,
      decline: `Hello ${b.guest_name}, thank you for your request. Unfortunately we cannot serve ${when}. Could we offer you another time?`,
    };
    const ref = b.public_token.slice(0, 6).toUpperCase();
    const track = `\n\nYour reference: ${ref}\nCheck your booking status any time: ${location.origin}/booking/${b.public_token}`;
    return `https://wa.me/${this.intl(b.phone)}?text=${encodeURIComponent(texts[kind] + track)}`;
  }
}