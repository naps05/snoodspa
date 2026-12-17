import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, LookupMatch, WA_NUMBER } from '../api.service';

@Component({
  selector: 'app-track-booking',
  imports: [FormsModule, DatePipe],
  template: `
    <section id="track" class="track">
      <div class="box">
        <h2>Already booked?</h2>
        @if (matches().length) {
          <p class="note">We found {{ matches().length }} bookings. Tap the one you want to open.</p>
          <ul class="list">
            @for (m of matches(); track m.token) {
              <li>
                <a [href]="'/booking/' + m.token">
                  <b>{{ m.name }}</b>
                  <span>{{ m.preferred_at | date: 'EEE d MMM y, h:mm a' : '+0300' }}</span>
                  <em [class]="'st ' + m.status">{{ label(m.status) }}</em>
                </a>
              </li>
            }
          </ul>
          <button class="back" type="button" (click)="matches.set([])">Search again</button>
        } @else {
        <p class="note">Find your booking and see its status. Choose how you want to look it up.</p>

        <div class="tabs" role="tablist">
          <button type="button" role="tab" [class.on]="mode() === 'ref'" [attr.aria-selected]="mode() === 'ref'" (click)="setMode('ref')">Reference code</button>
          <button type="button" role="tab" [class.on]="mode() === 'phone'" [attr.aria-selected]="mode() === 'phone'" (click)="setMode('phone')">Phone number</button>
        </div>

        <form (ngSubmit)="find()" novalidate>
          <label>Name on the booking
            <input name="name" [(ngModel)]="name" autocomplete="name">
          </label>

          @if (mode() === 'ref') {
            <label>Reference code
              <input name="ref" class="code" [(ngModel)]="ref" maxlength="6" placeholder="e.g. 3F9A2C" autocomplete="off">
            </label>
          } @else {
            <label>Phone number used on the booking
              <input name="phone" type="tel" inputmode="tel" [(ngModel)]="phone" placeholder="05XXXXXXXX" autocomplete="tel">
            </label>
          }

          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

          <button class="btn" type="submit" [disabled]="busy()">
            {{ busy() ? 'Searching...' : 'Find my booking' }}
          </button>
        </form>

        <p class="help">
          Still can't find it?
          <a [href]="wa()" target="_blank" rel="noopener">Message us on WhatsApp</a>
          and we will help.
        </p>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .track { padding: 20px 22px 70px; }
      .box { max-width: 520px; margin: 0 auto; padding: 28px 24px; background: linear-gradient(135deg, #15472f, #0a2b1d); border: 1px solid var(--gold); border-radius: 22px; box-shadow: inset 0 0 0 3px #0c3022, inset 0 0 0 4px var(--line); }
      h2 { font-size: 38px; color: var(--gold2); }
      .note { color: var(--mute); margin: 8px 0 18px; }
      .tabs { display: flex; gap: 8px; margin-bottom: 18px; }
      .tabs button { flex: 1; cursor: pointer; font: inherit; font-size: 15px; font-weight: 700; padding: 9px 12px; border-radius: 999px; background: none; color: var(--gold2); border: 1px solid var(--line); }
      .tabs button.on { background: linear-gradient(135deg, var(--gold2), var(--gold)); color: #10281c; border-color: transparent; }
      label { display: block; margin-bottom: 14px; font-size: 14px; color: var(--mute); }
      input { display: block; width: 100%; margin-top: 6px; padding: 12px 14px; font: inherit; font-size: 16px; color: #10281c; background: #eaf1ff; border: 1px solid var(--line); border-radius: 12px; }
      input.code { text-transform: uppercase; letter-spacing: 0.2em; font-weight: 700; }
      .error { color: #f1b3a9; margin: 0 0 14px; }
      .btn { width: 100%; border: 0; cursor: pointer; font: inherit; font-weight: 700; background: linear-gradient(135deg, var(--gold2), var(--gold)); color: #10281c; padding: 13px 24px; border-radius: 999px; }
      .btn:disabled { opacity: 0.6; cursor: default; }
      .help { margin: 16px 0 0; font-size: 14px; color: var(--mute); }
      .help a { color: var(--gold2); }
      .list { list-style: none; margin: 0 0 16px; padding: 0; display: grid; gap: 10px; }
      .list a { display: grid; gap: 2px; padding: 12px 16px; text-decoration: none; color: var(--ink); border: 1px solid var(--gold); border-radius: 14px; background: rgba(255, 255, 255, 0.04); }
      .list a:hover { background: rgba(217, 180, 91, 0.14); }
      .list span { color: var(--mute); font-size: 14px; }
      .st { font-style: normal; font-size: 13px; font-weight: 700; color: var(--gold2); }
      .st.confirmed { color: #7fd6a2; }
      .st.cancelled { color: #f1b3a9; }
      .back { background: none; border: 0; cursor: pointer; font: inherit; color: var(--gold2); text-decoration: underline; padding: 0; }
    `,
  ],
})
export class TrackBooking {
  private api = inject(ApiService);

  mode = signal<'ref' | 'phone'>('ref');
  ref = '';
  phone = '';
  name = '';
  busy = signal(false);
  error = signal('');
  matches = signal<LookupMatch[]>([]);

  label(status: string) {
    return (
      { new: 'Request received', confirmed: 'Confirmed', done: 'Completed', cancelled: 'Not confirmed' } as Record<string, string>
    )[status] ?? status;
  }

  setMode(m: 'ref' | 'phone') {
    this.mode.set(m);
    this.error.set('');
  }

  find() {
    this.error.set('');
    const name = this.name.trim();
    const body: { name: string; ref?: string; phone?: string } = { name };

    if (name.length < 3) {
      this.error.set('Please enter the name you booked with.');
      return;
    }
    if (this.mode() === 'ref') {
      if (this.ref.trim().length !== 6) {
        this.error.set('Please enter your 6-character reference code.');
        return;
      }
      body.ref = this.ref.trim();
    } else {
      if (this.phone.replace(/\D/g, '').length < 9) {
        this.error.set('Please enter the full phone number used on the booking.');
        return;
      }
      body.phone = this.phone.trim();
    }

    this.busy.set(true);
    this.api.lookup(body).subscribe({
      next: (r) => {
        if (r.matches?.length) {
          this.busy.set(false);
          this.matches.set(r.matches);
        } else if (r.token) {
          location.href = `/booking/${r.token}`;
        }
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(
          e.status === 429
            ? 'Too many tries. Please wait a few minutes, or message us on WhatsApp.'
            : e.status === 404 || e.status === 400
              ? 'We could not find a booking with those details. Check the name and the ' +
                (this.mode() === 'ref' ? 'reference code.' : 'phone number.')
              : 'Something went wrong. Please try again, or message us on WhatsApp.',
        );
      },
    });
  }

  wa() {
    const text = 'Hello Snood Spa, I need help finding my booking. Could you resend my booking link?';
    return `https://wa.me/${WA_NUMBER}?text=` + encodeURIComponent(text);
  }
}