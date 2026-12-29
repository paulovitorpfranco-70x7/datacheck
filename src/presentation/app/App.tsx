import { lazy, Suspense } from "react";
import { Toaster } from "@/shared/ui/toaster";
import { Toaster as Sonner } from "@/shared/ui/sonner";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import Login from "../pages/Login";
import NotFound from "../pages/NotFound";

// Infrastructure - HttpClient
import { api, publicApi } from "@/infrastructure/http/api";

// Presentation - Auth Composition Bridge
import { AuthCompositionProvider } from "./AuthCompositionProvider";

// Presentation - ProductsImport Composition Bridge
import { ProductsImportProvider } from "../contexts/ProductsImportContext";

// Presentation - Theme Provider
import { ThemeProvider } from "../contexts/ThemeContext";

// Páginas carregadas só quando abertas
const EmployeeDashboard = lazy(() => import("../pages/EmployeeDashboard"));
const ManagerDashboard = lazy(() => import("../pages/ManagerDashboard"));
const ControlTable = lazy(() => import("../pages/ControlTable"));
const WithdrawnProducts = lazy(() => import("../pages/WithdrawnProducts"));
const BatchRegister = lazy(() => import("../pages/BatchRegister"));
const OtherBranchesTable = lazy(() => import("../pages/OtherBranchesTable"));
const RegisterExternalBatch = lazy(() => import("../pages/RegisterExternalBatch"));
const ProductImport = lazy(() => import("../pages/ProductImport"));
const UserManagement = lazy(() => import("../pages/UserManagement"));
const StoreList = lazy(() => import("../pages/StoreList").then((page) => ({ default: page.StoreList })));

const App = () => (
  <ThemeProvider>
      <AuthCompositionProvider httpClient={publicApi}>
          <ProductsImportProvider httpClient={api}>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter basename={import.meta.env.BASE_URL}>
                <Suspense fallback={<p className="p-6 text-muted-foreground">Carregando...</p>}>
                <Routes>
                  {/* Rota pública */}
                  <Route path="/login" element={<Login />} />

                  {/* Rotas protegidas - qualquer usuário autenticado */}
                  <Route path="/" element={
                    <ProtectedRoute>
                      <EmployeeDashboard />
                    </ProtectedRoute>
                  } />
                  <Route path="/dashboard" element={
                    <ProtectedRoute>
                      <EmployeeDashboard />
                    </ProtectedRoute>
                  } />
                  <Route path="/controle" element={
                    <ProtectedRoute>
                      <ControlTable />
                    </ProtectedRoute>
                  } />
                  <Route path="/retirados" element={
                    <ProtectedRoute>
                      <WithdrawnProducts />
                    </ProtectedRoute>
                  } />
                  <Route path="/cadastro" element={
                    <ProtectedRoute>
                      <BatchRegister />
                    </ProtectedRoute>
                  } />
                  <Route path="/outras-filiais" element={
                    <ProtectedRoute>
                      <OtherBranchesTable />
                    </ProtectedRoute>
                  } />
                  <Route path="/outras-filiais/cadastro" element={
                    <ProtectedRoute>
                      <RegisterExternalBatch />
                    </ProtectedRoute>
                  } />

                  {/* Rotas protegidas - apenas gestores */}
                  <Route path="/gerente" element={
                    <ProtectedRoute requiredRoles={['supervisor', 'store_manager']}>
                      <ManagerDashboard />
                    </ProtectedRoute>
                  } />
                  <Route path="/importar" element={
                    <ProtectedRoute requiredRoles={['supervisor', 'store_manager']}>
                      <ProductImport />
                    </ProtectedRoute>
                  } />
                  <Route path="/usuarios" element={
                    <ProtectedRoute requiredRoles={['supervisor', 'store_manager']}>
                      <UserManagement />
                    </ProtectedRoute>
                  } />
                  <Route path="/lojas" element={
                    <ProtectedRoute requiredRoles={['supervisor', 'store_manager']}>
                      <StoreList />
                    </ProtectedRoute>
                  } />
                  <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
              </BrowserRouter>
            </TooltipProvider>
          </ProductsImportProvider>
      </AuthCompositionProvider>
  </ThemeProvider>
);

export default App;
