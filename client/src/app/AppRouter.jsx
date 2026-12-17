import { Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { InventoryPage } from '../features/inventory/index.js';
import { ShipmentDetailPage, ShipmentsPage } from '../features/shipments/index.js';
import { MapPage } from '../features/simulation/index.js';
import { Skeleton } from '../shared/ui/Skeleton.jsx';
import { Layout } from './Layout.jsx';

function PageFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Layout>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<ShipmentsPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/shipments/:id" element={<ShipmentDetailPage />} />
            <Route path="/simulation" element={<MapPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Layout>
    </BrowserRouter>
  );
}
