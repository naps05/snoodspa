import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ApiService, BookingStatus, WA_NUMBER } from '../api.service';

const INFO: Record<string, { title: string; text: string }> = {
  new: {
    title: 'Request received',
    text: 'We are checking availability and will message you shortly to confirm your time.',
  },
  confirmed: {
    title: 'Confirmed',
    text: 'Your booking is confirmed. Our therapist will arrive at the time below.',
  },
  done: {
    title: 'Completed',
    text: 'Thank you for choosing Snood. We hope you enjoyed your session.',
  },
  cancelled: {
    title: 'Not confirmed',
    text: 'We could not confirm this booking. Please message us on WhatsApp to arrange another time.',
  },
};

@Component({
  selector: 'app-root',
  imports: [DatePipe],
  template: `
    <header class="top">
      <a class="brand" href="/">
        <img src="img/snood-mark.svg" alt="" width="44" height="36" />
        <span>Snood</span>
      </a>
    </header>

    <main class="box">
      @switch (state()) {
        @case ('loading') {
          <p class="soft">Loading your booking...</p>
        }
        @case ('missing') {
          <h1>Booking not found</h1>
          <p class="soft">We could not find this booking. Please check that the link is complete, or message us on WhatsApp.</p>
          <a class="btn" [href]="wa()" target="_blank" rel="noopener">Message us on WhatsApp</a>
        }
        @case ('error') {
          <h1>Something went wrong</h1>
          <p class="soft">We could not load your booking right now. Please try again in a moment.</p>
          <button class="btn" type="button" (click)="load()">Try again</button>
        }
        @default {
          @if (data(); as d) {
            <p class="ref">Reference {{ ref }}</p>
            <h1>Your booking</h1>
            <p [class]="'chip ' + d.status">{{ info(d).title }}</p>
            <p class="msg">{{ info(d).text }}</p>

            <dl>
              <dt>Booking</dt>
              <dd>{{ name(d) }}</dd>
              <dt>{{ d.status === 'new' ? 'Requested time' : 'Time' }}</dt>
              <dd>{{ d.preferred_at | date: 'EEEE d MMMM y, h:mm a' : '+0300' }}</dd>
              <dt>People</dt>
              <dd>{{ d.people_count }}</dd>
              @if (price(d) !== null) {
                <dt>Price</dt>
                <dd>{{ price(d) }} SR</dd>
              }
              @if (d.therapist_name) {
                <dt>Therapist</dt>
                <dd>{{ d.therapist_name }}</dd>
              }
            </dl>

            <div class="actions">
              <button class="btn" type="button" (click)="load()">Refresh status</button>
              <a class="btn ghost" [href]="wa()" target="_blank" rel="noopener">Message us on WhatsApp</a>
            </div>
          }
        }
      }
    </main>
  `,
  styles: [
    `
      :host { display: block; min-height: 100vh; background: var(--bg); }
      .top { height: 64px; display: flex; align-items: center; padding: 0 clamp(16px, 4vw, 40px); background: var(--deep); border-bottom: 1px solid var(--line); }
      .brand { display: flex; align-items: center; gap: 12px; text-decoration: none; color: var(--gold2); }
      .brand span { font: 600 28px/1 'Cormorant Garamond', serif; letter-spacing: 0.05em; }
      .box { max-width: 560px; margin: 40px auto; padding: 28px 24px; background: linear-gradient(135deg, #15472f, #0a2b1d); border: 1px solid var(--gold); border-radius: 22px; box-shadow: inset 0 0 0 3px #0c3022, inset 0 0 0 4px var(--line); }
      @media (max-width: 600px) { .box { margin: 20px 14px; } }
      h1 { font-size: 40px; color: var(--gold2); margin: 4px 0 12px; }
      .ref { margin: 0; color: var(--mute); font-size: 14px; letter-spacing: 0.08em; text-transform: uppercase; }
      .soft { color: var(--mute); }
      .msg { margin: 10px 0 20px; color: var(--ink); }
      .chip { display: inline-block; margin: 0; padding: 6px 16px; border-radius: 999px; font-weight: 700; font-size: 15px; border: 1px solid var(--gold); color: var(--gold2); }
      .chip.confirmed { background: #1f7a4a; border-color: #1f7a4a; color: #fff; }
      .chip.done { background: rgba(255, 255, 255, 0.12); color: var(--ink); }
      .chip.cancelled { border-color: #c9695a; color: #f1b3a9; }
      dl { display: grid; grid-template-columns: 120px 1fr; gap: 10px 14px; margin: 0 0 24px; padding: 16px 0; border-block: 1px solid var(--line); }
      dt { color: var(--mute); }
      dd { margin: 0; }
      .actions { display: flex; flex-wrap: wrap; gap: 10px; }
      .btn { display: inline-block; text-align: center; border: 0; cursor: pointer; font: inherit; font-weight: 700; text-decoration: none; background: linear-gradient(135deg, var(--gold2), var(--gold)); color: #10281c; padding: 12px 24px; border-radius: 999px; }
      .btn.ghost { background: none; color: var(--gold2); border: 1px solid var(--gold); padding: 11px 23px; }
    `,
  ],
})
export class StatusPage {
  private api = inject(ApiService);

  token = location.pathname.split('/')[2] ?? '';
  ref = this.token.slice(0, 6).toUpperCase();
  state = signal<'loading' | 'ready' | 'missing' | 'error'>('loading');
  data = signal<BookingStatus | null>(null);

  constructor() {
    this.load();
  }

  load() {
    this.api.bookingStatus(this.token).subscribe({
      next: (d) => {
        this.data.set(d);
        this.state.set('ready');
      },
      error: (e) => this.state.set(e.status === 404 ? 'missing' : 'error'),
    });
  }

  info(d: BookingStatus) {
    return INFO[d.status] ?? INFO['new'];
  }

  name(d: BookingStatus) {
    return d.services?.name_en ?? d.packages?.name_en ?? '';
  }

  price(d: BookingStatus) {
    return d.final_price_sar ?? d.services?.price_sar ?? d.packages?.price_sar ?? null;
  }

  wa() {
    const text = `Hello Snood Spa, I have a question about my booking (reference ${this.ref}).`;
    return `https://wa.me/${WA_NUMBER}?text=` + encodeURIComponent(text);
  }
}