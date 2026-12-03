import { CatalogProvider } from "@/components/CatalogProvider";
import { AppRoutes } from "./routes";

function App() {
  return (
    <CatalogProvider>
      <AppRoutes />
    </CatalogProvider>
  );
}

export default App;
