import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { routes } from './routes';

// Vite fills in the path the site is served from.
const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });

export function App() {
  return <RouterProvider router={router} />;
}
