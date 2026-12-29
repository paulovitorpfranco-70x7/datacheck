import { Toaster } from "@/shared/ui/toaster";
import { Toaster as Sonner } from "@/shared/ui/sonner";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import Login from "../pages/Login";
import ControlTable from "../pages/ControlTable";
import WithdrawnProducts from '../pages/WithdrawnProducts';
import EmployeeDashboard from "../pages/EmployeeDashboard";
import ManagerDashboard from "../pages/ManagerDashboard";
import BatchRegister from "../pages/BatchRegister";
import ProductImport from "../pages/ProductImport";
import UserManagement from "../pages/UserManagement";
import { StoreList } from "../pages/StoreList";
import OtherBranchesTable from "../pages/OtherBranchesTable";
import RegisterExternalBatch from "../pages/RegisterExternalBatch";
import NotFound from "../pages/NotFound";

// Infrastructure - HttpClient
import { FetchHttpClient } from "@/infrastructure/http/FetchHttpClient";
import { AuthenticatedHttpClient } from "@/infrastructure/http/AuthenticatedHttpClient";

// Presentation - Stock Composition Bridge
import { StockCompositionProvider } from "./StockCompositionProvider";

// Presentation - Auth Composition Bridge
import { AuthCompositionProvider } from "./AuthCompositionProvider";

// Presentation - ProductsImport Composition Bridge
import { ProductsImportProvider } from "../contexts/ProductsImportContext";

// Presentation - Theme Provider
import { ThemeProvider } from "../contexts/ThemeContext";

// ═══════════════════════════════════════════════════════════════
// Instâncias de Infrastructure (criadas UMA única vez)
// ═══════════════════════════════════════════════════════════════
// API URL: usa variável de ambiente ou fallback para localhost
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";
const queryClient = new QueryClient();
const httpClient = new FetchHttpClient(API_BASE_URL);
const authedHttpClient = new AuthenticatedHttpClient(httpClient, () => localStorage.getItem("datacheck_token"));
const getToken = () => localStorage.getItem("datacheck_token");

const App = () => (
  <ThemeProvider>
    <QueryClientProvider client={queryClient}>
      <AuthCompositionProvider httpClient={httpClient}>
        <StockCompositionProvider httpClient={authedHttpClient}>
          <ProductsImportProvider baseUrl={API_BASE_URL} getToken={getToken}>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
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
              </BrowserRouter>
            </TooltipProvider>
          </ProductsImportProvider>
        </StockCompositionProvider>
      </AuthCompositionProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
