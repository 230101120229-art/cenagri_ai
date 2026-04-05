export const normalizeRole = (role = '') => {
  const raw = String(role || '').trim().toLowerCase();

  if (raw === 'admin' || raw === 'superadmin' || raw === 'super_admin') {
    return 'admin';
  }
  if (raw === 'store' || raw === 'store_owner' || raw === 'warehouse' || raw === 'storage') {
    return 'store';
  }
  if (raw === 'local_buyer' || raw === 'localbuyer' || raw === 'local-crop-buyer') return 'local_buyer';
  if (raw === 'worker' || raw === 'farm_worker' || raw === 'labor') return 'worker';
  if (raw === 'equipment_owner' || raw === 'equipment-provider' || raw === 'equipment') return 'equipment_owner';
  if (raw === 'buyer') return 'buyer';
  if (raw === 'transporter' || raw === 'transport') return 'transporter';
  if (raw === 'seller') return 'farmer';
  return 'farmer';
};

export const getDashboardRouteForRole = (role = '') => {
  const normalized = normalizeRole(role);

  if (normalized === 'admin') return '/admin-panel';
  if (normalized === 'buyer') return '/buyer-dashboard';
  if (normalized === 'local_buyer') return '/local-shop-dashboard';
  if (normalized === 'worker') return '/worker-hub';
  if (normalized === 'equipment_owner') return '/equipment-hub';
  if (normalized === 'transporter') return '/transporter-dashboard';
  if (normalized === 'store') return '/store-dashboard';
  return '/dashboard';
};
