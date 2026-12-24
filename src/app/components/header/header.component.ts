import { Component, ElementRef, EventEmitter, HostListener, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { catchError, of } from 'rxjs';
import { CartService } from '../../core/services/cart.service';
import { AuthApiService } from '../../core/services/auth-api.service';
import { GameApiService } from '../../core/services/game-api.service';
import { GameResponse } from '../../core/models/catalog.model';
import { getGameCoverFallback, resolveGameCoverUrl } from '../../core/utils/gacha-visual-catalog.util';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive],
  template: `
    <header class="wg-header">
      <div class="wg-container header-container">
        <!-- Left: Drawer Menu Button -->
        <button type="button" class="btn-menu" (click)="toggleMobileMenu()" aria-label="Menu">
          <span class="hamburger-bar"></span>
          <span class="hamburger-bar"></span>
          <span class="hamburger-bar"></span>
        </button>

        <!-- Brand Logo -->
        <a routerLink="/" class="brand-logo" (click)="scrollToTopOnly()">
          <span class="logo-icon">⭐</span>
          <span class="wibu">WIBU</span><span class="gem">GEM</span>
          <span class="badge-hub">GameHub</span>
        </a>

        <!-- Desktop Search Bar with Live Game Suggestions -->
        <div class="search-box desktop-only">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            [(ngModel)]="searchKeyword"
            (ngModelChange)="onSearchInput()"
            (focus)="onSearchFocus()"
            (keydown)="onSearchKeydown($event)"
            placeholder="Tìm kiếm game, tài khoản, SKU..."
            class="search-input"
            role="combobox"
            aria-autocomplete="list"
            [attr.aria-expanded]="showSuggestions"
            aria-label="Tìm kiếm game, tài khoản, SKU" />
          <button *ngIf="searchKeyword" type="button" class="btn-clear" (click)="clearSearch()" aria-label="Xóa từ khóa">✕</button>

          <!-- Live Game Suggestions Dropdown -->
          <div *ngIf="showSuggestions && searchKeyword.trim()" class="search-suggestions" role="listbox">
            <ng-container *ngIf="filteredGames.length > 0; else noGameMatch">
              <div class="suggestions-label">Gợi ý tựa game</div>
              <button
                type="button"
                *ngFor="let g of filteredGames; let i = index"
                class="suggestion-item"
                [class.active]="i === activeSuggestionIndex"
                role="option"
                [attr.aria-selected]="i === activeSuggestionIndex"
                (mousedown)="$event.preventDefault(); selectSuggestedGame(g)">
                <img
                  [src]="getGameCover(g)"
                  [alt]="g.name"
                  referrerpolicy="no-referrer"
                  class="suggestion-thumb"
                  (error)="onThumbError($event, g.slug)" />
                <div class="suggestion-info">
                  <span class="suggestion-name">{{ g.name }}</span>
                  <span class="suggestion-sub">{{ g.publisher || 'GameHub' }}</span>
                </div>
                <span class="suggestion-arrow">→</span>
              </button>
            </ng-container>
            <ng-template #noGameMatch>
              <div class="suggestions-empty">Không tìm thấy tựa game khớp "{{ searchKeyword.trim() }}"</div>
            </ng-template>
            <button
              type="button"
              class="suggestion-search-all"
              (mousedown)="$event.preventDefault(); onSearch()">
              🔍 Tìm tất cả sản phẩm với "<strong>{{ searchKeyword.trim() }}</strong>"
            </button>
          </div>
        </div>

        <!-- Desktop Nav Links -->
        <nav class="nav-links desktop-only">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="nav-item" (click)="scrollToTopOnly()">Trang chủ</a>
          <a routerLink="/games" routerLinkActive="active" class="nav-item" (click)="scrollToTopOnly()">Danh mục game</a>
          <a href="javascript:void(0)" class="nav-item" (click)="openOrders.emit()">
            <span class="nav-icon-badge">📦</span> Đơn hàng
          </a>
          <a href="javascript:void(0)" class="nav-item" (click)="openSupport.emit()">
            <span class="nav-icon-badge">💬</span> Hỗ trợ
          </a>
          <a *ngIf="authService.isStaff()" href="javascript:void(0)" class="nav-item" (click)="goToAdmin()">
            <span class="nav-icon-badge">🛡️</span> Quản trị
          </a>
        </nav>

        <!-- Actions: Auth & Cart -->
        <div class="header-actions">
          <!-- Theme Toggle Switch (Light / Dark Gacha Mode) -->
          <button
            type="button"
            class="theme-toggle-btn"
            [class.is-dark]="isDarkMode"
            (click)="toggleDarkMode()"
            [title]="isDarkMode ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối Gacha Neon'"
            aria-label="Chuyển giao diện Sáng/Tối">
            <span class="theme-track">
              <span class="theme-icon sun">☀️</span>
              <span class="theme-icon moon">🌙</span>
              <span class="theme-thumb"></span>
            </span>
          </button>

          <!-- CART PILL BUTTON -->
          <button type="button" class="wg-cart-pill" (click)="openCart.emit()">
            <span class="cart-icon">🛒</span>
            <span class="cart-label desktop-only">Giỏ hàng</span>
            <span class="cart-badge">{{ cartService.getItemCount() }}</span>
          </button>

          <!-- AUTH ACTIONS (DESKTOP) -->
          <div class="auth-box desktop-only">
            <!-- If NOT logged in -->
            <ng-container *ngIf="!(authService.currentUser$ | async)">
              <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="openLogin.emit()">
                Đăng nhập
              </button>
              <button type="button" class="btn-pill btn-pill-primary btn-pill-sm" (click)="openRegister.emit()">
                Đăng ký
              </button>
            </ng-container>

            <!-- If LOGGED IN -->
            <div *ngIf="authService.currentUser$ | async as user" class="user-menu-wrapper">
              <div class="user-pill" (click)="showUserDropdown = !showUserDropdown">
                <img *ngIf="user.avatarUrl" [src]="user.avatarUrl" [alt]="user.fullName" class="user-avatar-img" (error)="user.avatarUrl = undefined" />
                <div *ngIf="!user.avatarUrl" class="user-avatar">{{ getInitials(user.fullName) }}</div>
                <div class="user-info">
                  <span class="user-name">{{ user.fullName }}</span>
                  <span class="user-wallet">{{ user.roles[0] || 'CUSTOMER' }}</span>
                </div>
                <span class="caret">▾</span>
              </div>

              <!-- User Dropdown Menu -->
              <div *ngIf="showUserDropdown" class="user-dropdown" (click)="showUserDropdown = false">
                <div class="dropdown-header">
                  <strong>{{ user.fullName }}</strong>
                  <small>{{ user.email }}</small>
                  <div class="wallet-chip">
                    Vai trò: <strong>{{ user.roles.join(', ') }}</strong>
                  </div>
                </div>
                <a href="javascript:void(0)" class="dropdown-item" (click)="goToProfile()">
                  👤 Thông tin cá nhân
                </a>
                <a href="javascript:void(0)" class="dropdown-item" (click)="openOrders.emit()">
                  📦 Lịch sử đơn & Kho acc
                </a>
                <a *ngIf="authService.isStaff()" href="javascript:void(0)" class="dropdown-item" (click)="goToAdmin()">
                  🛡️ Trung tâm Quản trị
                </a>
                <div class="dropdown-divider"></div>
                <a href="javascript:void(0)" class="dropdown-item text-danger" (click)="logout()">
                  🚪 Đăng xuất
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>

    <!-- Mobile Drawer Menu -->
    <div *ngIf="showMobileMenu" class="mobile-drawer-overlay" (click)="closeMobileMenu()">
      <div class="mobile-drawer" (click)="$event.stopPropagation()">
        <div class="drawer-head">
          <div class="brand-logo">
            <span class="logo-icon">⭐</span>
            <span class="wibu">WIBU</span><span class="gem">GEM</span>
            <span class="badge-hub">GameHub</span>
          </div>
          <button type="button" class="btn-close" (click)="closeMobileMenu()" aria-label="Đóng menu">✕</button>
        </div>

        <!-- User Card in Drawer -->
        <div class="drawer-user-card">
          <ng-container *ngIf="authService.currentUser$ | async as user; else guestDrawer">
            <div class="drawer-user-row">
              <img *ngIf="user.avatarUrl" [src]="user.avatarUrl" [alt]="user.fullName" class="drawer-avatar-img" (error)="user.avatarUrl = undefined" />
              <div *ngIf="!user.avatarUrl" class="drawer-avatar">{{ getInitials(user.fullName) }}</div>
              <div class="drawer-user-info">
                <strong class="drawer-user-name">{{ user.fullName }}</strong>
                <span class="drawer-user-email">{{ user.email }}</span>
                <span class="drawer-role-pill">{{ user.roles[0] || 'CUSTOMER' }}</span>
              </div>
            </div>
          </ng-container>
          <ng-template #guestDrawer>
            <p class="greeting-text">Chào bạn! Đăng nhập để mua hàng và quản lý đơn hàng.</p>
            <div class="drawer-auth-btns">
              <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="openLogin.emit(); closeMobileMenu()">
                Đăng nhập
              </button>
              <button type="button" class="btn-pill btn-pill-primary btn-pill-sm" (click)="openRegister.emit(); closeMobileMenu()">
                Đăng ký
              </button>
            </div>
          </ng-template>
        </div>

        <!-- Drawer Navigation -->
        <div class="drawer-links">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="drawer-link" (click)="closeMobileMenu(); scrollToTopOnly()">
            <span class="drawer-icon">🏠</span><span>Trang chủ</span>
          </a>
          <a routerLink="/games" routerLinkActive="active" class="drawer-link" (click)="closeMobileMenu(); scrollToTopOnly()">
            <span class="drawer-icon">🎮</span><span>Danh mục game</span>
          </a>
          <a href="javascript:void(0)" class="drawer-link" (click)="openCart.emit(); closeMobileMenu()">
            <span class="drawer-icon">🛒</span><span>Giỏ hàng</span>
            <span *ngIf="cartService.getItemCount() > 0" class="drawer-badge">{{ cartService.getItemCount() }}</span>
          </a>
          <a *ngIf="authService.currentUser$ | async" href="javascript:void(0)" class="drawer-link" (click)="goToProfile(); closeMobileMenu()">
            <span class="drawer-icon">👤</span><span>Thông tin cá nhân</span>
          </a>
          <a href="javascript:void(0)" class="drawer-link" (click)="openOrders.emit(); closeMobileMenu()">
            <span class="drawer-icon">📦</span><span>Lịch sử đơn hàng</span>
          </a>
          <a href="javascript:void(0)" class="drawer-link" (click)="openSupport.emit(); closeMobileMenu()">
            <span class="drawer-icon">💬</span><span>Gửi liên hệ hỗ trợ</span>
          </a>
          <a *ngIf="authService.isStaff()" href="javascript:void(0)" class="drawer-link" (click)="goToAdmin(); closeMobileMenu()">
            <span class="drawer-icon">🛡️</span><span>Quản trị hệ thống</span>
          </a>
          <ng-container *ngIf="authService.currentUser$ | async">
            <div class="drawer-divider"></div>
            <a href="javascript:void(0)" class="drawer-link drawer-logout text-danger" (click)="logout(); closeMobileMenu()">
              <span class="drawer-icon">🚪</span><span>Đăng xuất</span>
            </a>
          </ng-container>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .wg-header {
      position: sticky;
      top: 0;
      left: 0;
      right: 0;
      height: 72px;
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--wg-border);
      z-index: 1000;
      transition: var(--wg-transition);
    }
    @media (max-width: 900px) {
      .wg-header {
        height: 60px;
      }
    }
    .header-container {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand-logo {
      display: flex;
      align-items: center;
      gap: 6px;
      font-family: var(--wg-font-display);
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.5px;
      text-decoration: none;
    }
    .logo-icon {
      font-size: 18px;
    }
    .wibu { color: var(--wg-cyan); }
    .gem { color: var(--wg-blue); }
    .badge-hub {
      font-size: 10px;
      font-weight: 700;
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
      padding: 2px 6px;
      border-radius: 4px;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      border: 1px solid var(--wg-blue-border);
    }
    .search-box {
      position: relative;
      flex: 1 1 240px;
      min-width: 220px;
      max-width: 340px;
      display: flex;
      align-items: center;
    }
    .search-suggestions {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      right: 0;
      min-width: 300px;
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius);
      box-shadow: var(--wg-shadow-drop);
      padding: 6px;
      z-index: 1100;
      display: flex;
      flex-direction: column;
      gap: 2px;
      max-height: 380px;
      overflow-y: auto;
    }
    .suggestions-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: var(--wg-ink-3);
      padding: 6px 10px 4px;
    }
    .suggestion-item {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border: none;
      background: transparent;
      border-radius: var(--wg-radius-sm);
      cursor: pointer;
      text-align: left;
      transition: var(--wg-transition);
    }
    .suggestion-item:hover,
    .suggestion-item.active {
      background: var(--wg-blue-surface);
    }
    .suggestion-thumb {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      object-fit: cover;
      flex-shrink: 0;
      border: 1px solid var(--wg-border);
      background: #f1f5f9;
    }
    .suggestion-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .suggestion-name {
      font-size: 13px;
      font-weight: 700;
      color: var(--wg-ink);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .suggestion-sub {
      font-size: 11px;
      color: var(--wg-ink-3);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .suggestion-arrow {
      font-size: 12px;
      color: var(--wg-blue);
      opacity: 0.7;
      flex-shrink: 0;
    }
    .suggestions-empty {
      padding: 10px 12px;
      font-size: 12.5px;
      color: var(--wg-ink-3);
      text-align: center;
    }
    .suggestion-search-all {
      margin-top: 4px;
      padding: 9px 10px;
      border: none;
      border-top: 1px solid var(--wg-border);
      background: transparent;
      color: var(--wg-blue);
      font-size: 12.5px;
      font-weight: 600;
      text-align: left;
      cursor: pointer;
      border-radius: 0 0 var(--wg-radius-sm) var(--wg-radius-sm);
      transition: var(--wg-transition);
    }
    .suggestion-search-all:hover {
      background: var(--wg-blue-soft);
    }
    .search-icon {
      position: absolute;
      left: 14px;
      font-size: 13px;
      opacity: 0.6;
      pointer-events: none;
    }
    .search-input {
      width: 100%;
      height: 40px;
      padding: 0 34px 0 38px;
      border-radius: var(--wg-radius-pill);
      border: 1px solid var(--wg-border-input);
      background: #f8fafc;
      font-size: 13px;
      color: var(--wg-ink);
      transition: var(--wg-transition);
    }
    .search-input:focus {
      outline: none;
      border-color: var(--wg-blue);
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(22, 104, 255, 0.12);
    }
    .btn-clear {
      position: absolute;
      right: 12px;
      background: none;
      border: none;
      font-size: 12px;
      color: var(--wg-ink-3);
      cursor: pointer;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 18px;
      flex-shrink: 0;
    }
    .nav-item {
      font-size: 14px;
      font-weight: 600;
      color: var(--wg-ink-2);
      transition: var(--wg-transition);
      display: flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
    }
    .nav-item:hover, .nav-item.active {
      color: var(--wg-blue);
    }
    .nav-icon-badge {
      font-size: 13px;
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .theme-toggle-btn {
      border: none;
      background: transparent;
      padding: 0;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
    }
    .theme-track {
      position: relative;
      width: 56px;
      height: 30px;
      border-radius: 999px;
      background: linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%);
      border: 1.5px solid #93c5fd;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 6px;
      transition: all 0.32s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .theme-toggle-btn.is-dark .theme-track {
      background: linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%);
      border-color: #6366f1;
      box-shadow: 0 0 14px rgba(99, 102, 241, 0.45);
    }
    .theme-icon {
      font-size: 13px;
      line-height: 1;
      z-index: 1;
      transition: transform 0.3s ease, opacity 0.3s ease;
    }
    .theme-toggle-btn.is-dark .theme-icon.sun { opacity: 0.45; transform: scale(0.8); }
    .theme-toggle-btn:not(.is-dark) .theme-icon.moon { opacity: 0.45; transform: scale(0.8); }
    .theme-thumb {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 23px;
      height: 23px;
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.25);
      transition: transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.3s ease;
    }
    .theme-toggle-btn.is-dark .theme-thumb {
      transform: translateX(26px);
      background: linear-gradient(135deg, #38bdf8 0%, #a855f7 100%);
    }
    .wg-cart-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 40px;
      padding: 0 16px;
      border-radius: var(--wg-radius-pill);
      border: 1.5px solid var(--wg-blue-border);
      background: var(--wg-blue-surface);
      color: var(--wg-blue);
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .wg-cart-pill:hover {
      background: var(--wg-blue-soft);
      border-color: var(--wg-blue);
      transform: translateY(-1px);
    }
    .cart-badge {
      background: var(--wg-blue);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      min-width: 20px;
      height: 20px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .auth-box {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .user-menu-wrapper {
      position: relative;
    }
    .user-pill {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px 4px 4px;
      border-radius: var(--wg-radius-pill);
      background: var(--wg-chip-bg);
      border: 1px solid var(--wg-border);
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .user-pill:hover {
      background: var(--wg-chip-hover);
      border-color: var(--wg-blue-border);
    }
    .user-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--wg-gradient-blue);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 12px;
    }
    .user-info {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
    }
    .user-avatar-img {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      object-fit: cover;
      border: 1.5px solid var(--wg-blue-border);
      background: var(--wg-blue-surface);
    }
    .user-name {
      font-size: 12px;
      font-weight: 600;
      color: var(--wg-ink);
    }
    .user-wallet {
      font-size: 11px;
      font-weight: 700;
      color: var(--wg-blue);
    }
    .caret {
      font-size: 11px;
      color: var(--wg-ink-3);
    }
    .user-dropdown {
      position: absolute;
      top: 48px;
      right: 0;
      width: 240px;
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius);
      box-shadow: var(--wg-shadow-drop);
      padding: 8px;
      display: flex;
      flex-direction: column;
      animation: fadeIn 0.15s ease-out;
    }
    .dropdown-header {
      padding: 8px 12px 10px;
      border-bottom: 1px solid var(--wg-border);
      display: flex;
      flex-direction: column;
    }
    .dropdown-header strong {
      font-size: 13px;
      color: var(--wg-ink);
    }
    .dropdown-header small {
      font-size: 11px;
      color: var(--wg-ink-3);
    }
    .wallet-chip {
      font-size: 11px;
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
      padding: 3px 8px;
      border-radius: 4px;
      margin-top: 6px;
    }
    .dropdown-item {
      padding: 8px 12px;
      font-size: 13px;
      color: var(--wg-ink-2);
      border-radius: var(--wg-radius-sm);
      transition: var(--wg-transition);
    }
    .dropdown-item:hover {
      background: var(--wg-chip-bg);
      color: var(--wg-blue);
    }
    .dropdown-divider {
      height: 1px;
      background: var(--wg-border);
      margin: 6px 0;
    }
    .text-danger {
      color: var(--wg-danger) !important;
    }

    .btn-menu {
      width: 36px;
      height: 36px;
      flex-shrink: 0;
      border-radius: var(--wg-radius-sm);
      border: 1px solid var(--wg-border);
      background: var(--wg-card-bg);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      cursor: pointer;
    }
    .hamburger-bar {
      width: 18px;
      height: 2px;
      background: var(--wg-ink);
      border-radius: 2px;
    }

    /* Mobile Responsive Classes */
    .mobile-only {
      display: none;
    }
    @media (max-width: 900px) {
      .desktop-only {
        display: none !important;
      }
      .mobile-only {
        display: flex !important;
      }
    }

    /* Mobile Drawer */
    .mobile-drawer-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100vw;
      height: 100vh;
      height: 100dvh;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      z-index: 99999;
      display: flex;
    }
    .mobile-drawer {
      width: min(320px, 85vw);
      height: 100vh;
      height: 100dvh;
      background-color: var(--wg-card-bg);
      border-right: 1px solid var(--wg-border);
      box-shadow: 12px 0 36px rgba(0, 0, 0, 0.35);
      display: flex;
      flex-direction: column;
      overflow-y: auto;
      animation: slideInLeft 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      position: relative;
      z-index: 100000;
    }
    @keyframes slideInLeft {
      from { transform: translateX(-100%); }
      to { transform: translateX(0); }
    }
    .drawer-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 18px;
      background: var(--wg-card-bg);
      border-bottom: 1px solid var(--wg-border);
      flex-shrink: 0;
    }
    .btn-close {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1px solid var(--wg-border);
      background: var(--wg-chip-bg);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      color: var(--wg-ink-2);
      transition: var(--wg-transition);
    }
    .btn-close:hover {
      background: var(--wg-chip-hover);
      color: var(--wg-ink);
    }
    .drawer-user-card {
      padding: 16px 18px;
      background: var(--wg-blue-surface);
      border-bottom: 1px solid var(--wg-border);
      flex-shrink: 0;
    }
    .drawer-user-row {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .drawer-avatar,
    .drawer-avatar-img {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .drawer-avatar {
      background: var(--wg-gradient-blue);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 16px;
      box-shadow: 0 4px 12px rgba(22, 104, 255, 0.3);
    }
    .drawer-avatar-img {
      object-fit: cover;
      border: 2px solid var(--wg-blue-border);
    }
    .drawer-user-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .drawer-user-name {
      font-size: 14px;
      font-weight: 700;
      color: var(--wg-ink);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .drawer-user-email {
      font-size: 12px;
      color: var(--wg-ink-3);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .drawer-role-pill {
      align-self: flex-start;
      margin-top: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.4px;
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
      border: 1px solid var(--wg-blue-border);
    }
    .greeting-text {
      font-size: 13px;
      color: var(--wg-ink-2);
      margin-bottom: 12px;
    }
    .drawer-auth-btns {
      display: flex;
      gap: 8px;
    }
    .drawer-links {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 12px;
      background-color: var(--wg-card-bg);
      flex: 1;
      overflow-y: auto;
    }
    .drawer-link {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 11px 14px;
      font-size: 14px;
      font-weight: 600;
      color: var(--wg-ink-2);
      border-radius: var(--wg-radius-sm);
      transition: var(--wg-transition);
    }
    .drawer-icon {
      width: 22px;
      text-align: center;
      font-size: 16px;
      flex-shrink: 0;
    }
    .drawer-badge {
      margin-left: auto;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--wg-blue);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .drawer-link:hover,
    .drawer-link.active {
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
    }
    .drawer-divider {
      height: 1px;
      background: var(--wg-border);
      margin: 6px 8px;
    }
    .drawer-logout:hover {
      background: rgba(239, 68, 68, 0.12);
      color: var(--wg-danger);
    }
  `]
})
export class HeaderComponent implements OnInit {
  @Output() searchEvent = new EventEmitter<string>();
  @Output() selectGameEvent = new EventEmitter<GameResponse>();
  @Output() openLogin = new EventEmitter<void>();
  @Output() openRegister = new EventEmitter<void>();
  @Output() openCart = new EventEmitter<void>();
  @Output() openRecharge = new EventEmitter<void>();
  @Output() openOrders = new EventEmitter<void>();
  @Output() openSupport = new EventEmitter<void>();

  searchKeyword = '';
  allGames: GameResponse[] = [];
  filteredGames: GameResponse[] = [];
  showSuggestions = false;
  activeSuggestionIndex = -1;
  defaultCover = '/images/games/wuthering-waves.png';

  showUserDropdown = false;
  showMobileMenu = false;
  isDarkMode = false;

  constructor(
    public cartService: CartService,
    public authService: AuthApiService,
    private gameService: GameApiService,
    private elRef: ElementRef,
    private router: Router
  ) {
    const savedTheme = localStorage.getItem('wg_theme_mode');
    this.isDarkMode = savedTheme === 'dark';
    this.applyTheme();
  }

  toggleDarkMode(): void {
    this.isDarkMode = !this.isDarkMode;
    localStorage.setItem('wg_theme_mode', this.isDarkMode ? 'dark' : 'light');
    this.applyTheme();
  }

  private applyTheme(): void {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('wg-dark', this.isDarkMode);
    }
  }

  ngOnInit(): void {
    this.gameService.getActiveGames(undefined, 0, 50)
      .pipe(catchError(() => of(null)))
      .subscribe(res => {
        if (res?.data?.content) {
          this.allGames = res.data.content;
        }
      });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.elRef.nativeElement.contains(event.target)) {
      this.showSuggestions = false;
      this.showUserDropdown = false;
    }
  }

  private normalizeText(text: string): string {
    return (text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  private getInitialsOfWords(text: string): string {
    return this.normalizeText(text)
      .split(/[\s:_-]+/)
      .filter(Boolean)
      .map(w => w[0])
      .join('');
  }

  onSearchInput(): void {
    const q = this.normalizeText(this.searchKeyword);
    this.activeSuggestionIndex = -1;
    if (!q) {
      this.filteredGames = [];
      this.showSuggestions = false;
      return;
    }
    this.filteredGames = this.allGames
      .filter(g =>
        this.normalizeText(g.name).includes(q) ||
        this.normalizeText(g.slug || '').includes(q) ||
        this.normalizeText(g.publisher || '').includes(q) ||
        this.getInitialsOfWords(g.name).includes(q)
      )
      .slice(0, 8);
    this.showSuggestions = true;
  }

  onSearchFocus(): void {
    if (this.searchKeyword.trim()) {
      this.onSearchInput();
    }
  }

  onSearchKeydown(event: KeyboardEvent): void {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' && this.filteredGames.length > 0) {
      event.preventDefault();
      this.showSuggestions = true;
      this.activeSuggestionIndex = (this.activeSuggestionIndex + 1) % this.filteredGames.length;
    } else if (event.key === 'ArrowUp' && this.filteredGames.length > 0) {
      event.preventDefault();
      this.showSuggestions = true;
      this.activeSuggestionIndex = this.activeSuggestionIndex <= 0
        ? this.filteredGames.length - 1
        : this.activeSuggestionIndex - 1;
    } else if (event.key === 'Escape') {
      this.showSuggestions = false;
      this.activeSuggestionIndex = -1;
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (this.showSuggestions && this.activeSuggestionIndex >= 0 && this.filteredGames[this.activeSuggestionIndex]) {
        this.selectSuggestedGame(this.filteredGames[this.activeSuggestionIndex]);
      } else {
        this.onSearch();
      }
    }
  }

  selectSuggestedGame(game: GameResponse): void {
    this.searchKeyword = game.name;
    this.showSuggestions = false;
    this.activeSuggestionIndex = -1;
    this.selectGameEvent.emit(game);
  }

  getGameCover(game: GameResponse): string {
    return resolveGameCoverUrl(game.slug, game.coverUrl, this.defaultCover);
  }

  onThumbError(event: Event, slug?: string): void {
    const img = event.target as HTMLImageElement;
    const fallback = getGameCoverFallback(slug, this.defaultCover);
    if (img && img.src !== fallback && !img.src.endsWith(fallback)) {
      img.src = fallback;
    }
  }

  goToProfile(): void {
    this.router.navigate(['/profile']);
  }

  goToAdmin(): void {
    this.router.navigate(['/admin']);
  }

  onSearch(): void {
    this.showSuggestions = false;
    this.activeSuggestionIndex = -1;
    this.searchEvent.emit(this.searchKeyword.trim());
  }

  clearSearch(): void {
    this.searchKeyword = '';
    this.filteredGames = [];
    this.showSuggestions = false;
    this.activeSuggestionIndex = -1;
    this.searchEvent.emit('');
  }

  toggleMobileMenu(): void {
    this.showMobileMenu = !this.showMobileMenu;
    if (this.showMobileMenu) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }

  closeMobileMenu(): void {
    this.showMobileMenu = false;
    document.body.style.overflow = '';
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    return parts[parts.length - 1][0].toUpperCase();
  }

  scrollToTop(event: Event): void {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  scrollToTopOnly(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  logout(): void {
    this.authService.logout();
    this.showUserDropdown = false;
  }
}
