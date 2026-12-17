import { lazy } from 'react';

export const ShipmentsPage = lazy(() => import('./pages/ShipmentsPage.jsx'));
export const ShipmentDetailPage = lazy(() => import('./pages/ShipmentDetailPage.jsx'));
export { StatusBadge } from './components/StatusBadge.jsx';
