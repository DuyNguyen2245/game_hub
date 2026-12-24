import { Routes } from '@angular/router';
import { StoreLayoutComponent } from './pages/store-layout/store-layout.component';
import { HomeComponent } from './pages/home/home.component';
import { GamesComponent } from './pages/games/games.component';
import { AdminComponent } from './pages/admin/admin.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    component: StoreLayoutComponent,
    children: [
      {
        path: '',
        component: HomeComponent,
        title: 'WibuGem x GameHub · Shop Game & Tài Khoản Reroll Uy Tín'
      },
      {
        path: 'games',
        component: GamesComponent,
        title: 'Danh Mục Game · WibuGem x GameHub'
      }
    ]
  },
  {
    path: 'profile',
    component: ProfileComponent,
    canActivate: [authGuard],
    title: 'Thông Tin Cá Nhân · WibuGem x GameHub'
  },
  {
    path: 'admin',
    component: AdminComponent,
    canActivate: [adminGuard],
    title: 'WibuGem Admin · Trung Tâm Quản Trị Hệ Thống'
  },
  {
    path: '**',
    redirectTo: ''
  }
];
