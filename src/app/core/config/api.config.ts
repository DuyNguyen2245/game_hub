export const API_CONFIG = {
  baseUrl: 'http://localhost:8088/api',
  endpoints: {
    health: '/health',
    register: '/auth/register',
    login: '/auth/login',
    profile: '/users/me',
    games: '/games',
    categories: '/categories',
    products: '/products',
    cart: '/cart',
    couponsActive: '/coupons/active',
    couponsValidate: '/coupons/validate',
    orders: '/orders',
    wallet: '/wallet',
    walletTopup: '/wallet/topup',
    payments: '/payments',
    tickets: '/tickets',
    adminGames: '/admin/games',
    adminCategories: '/admin/categories',
    adminProducts: '/admin/products',
    adminCoupons: '/admin/coupons',
    adminOrders: '/admin/orders',
    adminUsers: '/admin/users',
    adminInventory: '/admin/inventory',
    adminTickets: '/admin/tickets'
  },
  timeoutMs: 5000
};
