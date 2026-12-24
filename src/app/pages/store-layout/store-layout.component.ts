import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { HeaderComponent } from '../../components/header/header.component';
import { FooterComponent } from '../../components/footer/footer.component';
import { HomeComponent } from '../home/home.component';
import { AnnouncementModalComponent } from '../../components/announcement-modal/announcement-modal.component';
import { AuthModalComponent } from '../../components/auth-modal/auth-modal.component';
import { CartModalComponent } from '../../components/cart-modal/cart-modal.component';
import { ProductDetailModalComponent } from '../../components/product-detail-modal/product-detail-modal.component';
import { OrderHistoryModalComponent } from '../../components/order-history-modal/order-history-modal.component';
import { SupportModalComponent } from '../../components/support-modal/support-modal.component';
import { AuthApiService } from '../../core/services/auth-api.service';
import { ToastService } from '../../core/services/toast.service';
import { ProductResponse } from '../../core/models/product.model';
import { GameResponse } from '../../core/models/catalog.model';

@Component({
  selector: 'app-store-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    HeaderComponent,
    FooterComponent,
    AnnouncementModalComponent,
    AuthModalComponent,
    CartModalComponent,
    ProductDetailModalComponent,
    OrderHistoryModalComponent,
    SupportModalComponent
  ],
  template: `
    <!-- Header -->
    <app-header 
      (searchEvent)="onHeaderSearch($event)"
      (selectGameEvent)="onHeaderSelectGame($event)"
      (openLogin)="openAuthModal('login')"
      (openRegister)="openAuthModal('register')"
      (openCart)="showCartModal = true"
      (openOrders)="showOrdersModal = true"
      (openSupport)="showSupportModal = true">
    </app-header>

    <!-- Main Store Content -->
    <router-outlet (activate)="onOutletActivate($event)" (deactivate)="onOutletDeactivate()"></router-outlet>

    <!-- Footer -->
    <app-footer
      (openOrders)="showOrdersModal = true"
      (openAuth)="openAuthModal('login')"
      (openSupport)="showSupportModal = true">
    </app-footer>

    <!-- Modals -->
    <app-announcement-modal
      [isOpen]="showAnnouncementModal"
      (closeEvent)="showAnnouncementModal = false">
    </app-announcement-modal>

    <app-auth-modal
      [isOpen]="showAuthModal"
      [initialMode]="authMode"
      (closeEvent)="showAuthModal = false"
      (loginSuccess)="onLoginSuccess($event)">
    </app-auth-modal>

    <app-cart-modal
      [isOpen]="showCartModal"
      (closeEvent)="showCartModal = false"
      (orderCreatedEvent)="onOrderPlaced()">
    </app-cart-modal>

    <app-product-detail-modal
      [isOpen]="showDetailModal"
      [product]="selectedProduct"
      (closeEvent)="showDetailModal = false"
      (buyNowEvent)="onBuyNow($event)">
    </app-product-detail-modal>

    <app-order-history-modal
      [isOpen]="showOrdersModal"
      (closeEvent)="showOrdersModal = false">
    </app-order-history-modal>

    <app-support-modal
      [isOpen]="showSupportModal"
      (closeEvent)="showSupportModal = false"
      (openLoginEvent)="openAuthModal('login')">
    </app-support-modal>
  `
})
export class StoreLayoutComponent implements OnInit, OnDestroy {
  private activeHome?: HomeComponent;
  private outletSubs: Subscription[] = [];

  showAnnouncementModal = false;
  showAuthModal = false;
  authMode: 'login' | 'register' = 'login';
  showCartModal = false;
  showDetailModal = false;
  showOrdersModal = false;
  showSupportModal = false;

  selectedProduct: ProductResponse | null = null;

  constructor(
    public authService: AuthApiService,
    private toast: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const seen = sessionStorage.getItem('wg_seen_announcement');
    if (!seen) {
      setTimeout(() => {
        this.showAnnouncementModal = true;
        sessionStorage.setItem('wg_seen_announcement', 'true');
      }, 700);
    }
  }

  ngOnDestroy(): void {
    this.clearOutletSubs();
  }

  onOutletActivate(component: unknown): void {
    this.clearOutletSubs();
    if (component instanceof HomeComponent) {
      this.activeHome = component;
      this.outletSubs.push(
        component.openDetail.subscribe(p => this.onOpenDetail(p)),
        component.openAnnouncement.subscribe(() => {
          this.showAnnouncementModal = true;
        })
      );
    } else {
      this.activeHome = undefined;
    }
  }

  onOutletDeactivate(): void {
    this.clearOutletSubs();
    this.activeHome = undefined;
  }

  private clearOutletSubs(): void {
    this.outletSubs.forEach(s => s.unsubscribe());
    this.outletSubs = [];
  }

  onHeaderSearch(kw: string): void {
    if (this.activeHome) {
      this.activeHome.productKeyword = kw;
      this.activeHome.currentPage = 0;
      this.activeHome.loadProducts();

      const el = document.getElementById('products-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      this.router.navigate(['/'], { queryParams: kw ? { q: kw } : {} });
    }
  }

  onHeaderSelectGame(game: GameResponse): void {
    if (this.activeHome) {
      this.activeHome.selectedGameId = game.id;
      this.activeHome.productKeyword = '';
      this.activeHome.currentPage = 0;
      this.activeHome.loadResourceFacets();
      this.activeHome.loadProducts();

      const el = document.getElementById('products-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      this.router.navigate(['/'], { queryParams: { gameId: game.id } });
    }
  }

  openAuthModal(mode: 'login' | 'register'): void {
    this.authMode = mode;
    this.showAuthModal = true;
  }

  onLoginSuccess(roles: string[]): void {
    // Navigation is handled inside auth-modal.component.ts to avoid duplicate navigate.
  }

  onOpenDetail(product: ProductResponse): void {
    this.selectedProduct = product;
    this.showDetailModal = true;
  }

  onBuyNow(product: ProductResponse): void {
    this.showCartModal = true;
  }

  onOrderPlaced(): void {
    this.showOrdersModal = true;
  }
}
