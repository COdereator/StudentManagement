import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import api from "../api/api";

const AuthRoutes = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem("token");

      if (!token) { 
        setIsAuthenticated(false);
        setLoading(false);
        return;
      }

      try {
        const res = await api.get("/auth/me",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );
        
        localStorage.setItem('role', res.data.user.role)

        setIsAuthenticated(res.data.success);
      } catch (error) {
        localStorage.removeItem("token");
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, []);

  if (loading) {
    return <h2>Loading...</h2>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default AuthRoutes;