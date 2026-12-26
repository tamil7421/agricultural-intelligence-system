import { Navigate } from 'react-router-dom';

const AdminRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  if (!token || role !== 'Admin') {
    return <Navigate to="/admin-login" replace />;
  }

  return children;
};

export default AdminRoute;