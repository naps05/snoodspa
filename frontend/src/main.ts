import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { AdminPage } from './app/admin/admin';
import { StatusPage } from './app/status/status';

const path = location.pathname;
const root = path.startsWith('/admin')
  ? AdminPage
  : path.startsWith('/booking/')
    ? StatusPage
    : App;

bootstrapApplication(root, appConfig).catch((err) => console.error(err));