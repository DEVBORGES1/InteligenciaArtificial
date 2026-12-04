import { Navigate, useLocation, useParams } from 'react-router';
import { flashcardsPath, ROUTES } from './nav-items';

/** Old addresses kept working after the redesign (bookmarks, shared links). */
export function LibraryRedirect() {
  const { search } = useLocation();
  return <Navigate to={`${ROUTES.library}${search}`} replace />;
}

export function TutorRedirect() {
  const { id = '' } = useParams();
  const { search } = useLocation();
  return <Navigate to={`/cadernos/${id}${search}`} replace />;
}

export function NotebookFlashcardsRedirect() {
  const { id = '' } = useParams();
  return <Navigate to={flashcardsPath(id)} replace />;
}
