import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { ApiService } from '../api.service';

@Component({
  selector: 'app-booking-form',
  imports: [FormsModule],
  templateUrl: './booking-form.html',
  styleUrl: './booking-form.css',
})
export class BookingForm {
  private api = inject(ApiService);
  services = toSignal(this.api.services(), { initialValue: [] });
  packages = toSignal(this.api.packages(), { initialValue: [] });

  constructor() {
    effect(() => {
      const picked = this.api.choice();
      if (picked) this.f.target = picked;
    });
  }

  today = new Date().toISOString().slice(0, 10);
  state = signal<'idle' | 'sending' | 'done'>('idle');
  error = signal('');
  token = signal('');
  copied = signal(false);

  link() {
    return `${location.origin}/booking/${this.token()}`;
  }

  ref() {
    return this.token().slice(0, 6).toUpperCase();
  }

  copy() {
    navigator.clipboard?.writeText(this.link()).then(() => this.copied.set(true));
  }

  f = {
    guest_name: '', phone: '', area: '', address: '', map_link: '',
    target: '', people_count: 1, date: '', time: '',
    therapist_pref: 'any', guest_notes: '', website: '',
  };

  submit() {
    this.error.set('');
    const [kind, id] = this.f.target.split(':');
    const f = this.f;

    if (!f.guest_name.trim() || !f.phone.trim() || !f.area.trim() || !id || !f.date || !f.time) {
      this.error.set('Please fill in all the required fields.');
      return;
    }

    const body: Record<string, unknown> = {
      guest_name: f.guest_name.trim(),
      phone: f.phone.trim(),
      area: f.area.trim(),
      people_count: Number(f.people_count) || 1,
      preferred_at: `${f.date}T${f.time}:00+03:00`,
      therapist_pref: f.therapist_pref,
      website: f.website,
    };
    if (f.address.trim()) body['address'] = f.address.trim();
    if (f.map_link.trim()) body['map_link'] = f.map_link.trim();
    if (f.guest_notes.trim()) body['guest_notes'] = f.guest_notes.trim();
    if (kind === 'service') body['service_id'] = id;
    else body['package_id'] = id;

    this.state.set('sending');
    this.api.book(body).subscribe({
      next: (r) => {
        this.token.set(r.token ?? '');
        this.state.set('done');
      },
      error: (e) => {
        this.state.set('idle');
        const msg = e?.error?.message;
        this.error.set(
          Array.isArray(msg) ? msg.join('. ') : 'Something went wrong. Please check your details or message us on WhatsApp.',
        );
      },
    });
  }
}