import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { ApiService, Pack, Service } from './api.service';
import { BookingForm } from './booking-form/booking-form';
import { TrackBooking } from './track/track';

@Component({
  selector: 'app-root',
  imports: [BookingForm, TrackBooking],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private api = inject(ApiService);

  svcFailed = signal(false);
  pkFailed = signal(false);

  services = toSignal(
    this.api.services().pipe(
      catchError(() => {
        this.svcFailed.set(true);
        return of([] as Service[]);
      }),
    ),
    { initialValue: [] as Service[] },
  );

  packages = toSignal(
    this.api.packages().pipe(
      catchError(() => {
        this.pkFailed.set(true);
        return of([] as Pack[]);
      }),
    ),
    { initialValue: [] as Pack[] },
  );

  choose(kind: 'service' | 'package', id: string) {
    this.api.choice.set(`${kind}:${id}`);
  }

  wa(text: string) {
    return 'https://wa.me/966573525073?text=' + encodeURIComponent(text);
  }

  /** Gold icon from the Snood services poster, matched by service name. */
  icon(name: string) {
    const n = name.toLowerCase();
    const map: [string, string][] = [
      ['swedish', 'swedish'], ['shiatsu', 'shiatsu'], ['siatsu', 'shiatsu'], ['lomi', 'lomi'],
      ['thai', 'thai'], ['wood', 'wood'], ['full body', 'fullbody'], ['hot', 'hotstone'],
      ['cupping', 'cupping'], ['manicure', 'mani'], ['foot', 'foot'], ['moroccan', 'bath'],
      ['couple', 'couple'],
    ];
    const hit = map.find(([k]) => n.includes(k));
    return hit ? `img/svc-${hit[1]}.webp` : 'img/leaf.svg';
  }

  /** Round photo from the packages poster, matched by item name. */
  thumb(name: string) {
    const n = name.toLowerCase();
    if (n.includes('hot')) return 'img/pk-stone.webp';
    if (n.includes('moroccan') || n.includes('bath')) return 'img/pk-bath.webp';
    if (n.includes('manicure') || n.includes('pedicure')) return 'img/pk-mani.webp';
    if (n.includes('foot')) return 'img/pk-foot.webp';
    if (n.includes('thai')) return 'img/pk-thai.webp';
    if (n.includes('massage')) return 'img/pk-relax.webp';
    return 'img/leaf.svg';
  }

  /** "Snood Royal Package" -> "Royal" */
  tierName(p: Pack) {
    return p.name_en.replace(/^snood\s+/i, '').replace(/\s+package$/i, '');
  }
}