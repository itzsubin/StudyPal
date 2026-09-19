import React, { createContext, useState, useContext, useEffect } from 'react';
import authService from '../Services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        const checkUser = () => {
            const currentUser = authService.getCurrentUser();
            setUser(currentUser);
            setLoading(false);
        };
        checkUser();

        // Professional Auto-Logout check (runs every 10 seconds)
        const intervalId = setInterval(() => {
            // getCurrentUser checks expiry and automatically clears localStorage if expired.
            const currentUser = authService.getCurrentUser();
            
            setUser(prevUser => {
                // If state thinks we're logged in, but session just expired:
                if (prevUser && !currentUser) {
                    return null; // This triggers React to re-render and navigate to home automatically
                }
                return prevUser;
            });
        }, 10000);

        // Track user activity to extend session
        let lastActivity = Date.now();
        const handleActivity = () => {
            const now = Date.now();
            // Only update local storage once every minute to save performance
            if (now - lastActivity > 60000) {
                authService.extendSession();
                lastActivity = now;
            }
        };

        window.addEventListener('mousemove', handleActivity);
        window.addEventListener('keydown', handleActivity);
        window.addEventListener('click', handleActivity);
        window.addEventListener('scroll', handleActivity);

        return () => {
            clearInterval(intervalId);
            window.removeEventListener('mousemove', handleActivity);
            window.removeEventListener('keydown', handleActivity);
            window.removeEventListener('click', handleActivity);
            window.removeEventListener('scroll', handleActivity);
        };
    }, []);

    const login = async (email, password) => {
        setLoading(true);
        setError(null);
        try {
            // Mock login for UI development
            console.log('AuthContext: Mocking login success');
            const mockUser = { name: 'Test User', email: email || 'test@example.com' };
            // Simulate a short delay so loading state is visible
            await new Promise(resolve => setTimeout(resolve, 1500));
            authService.setSession(mockUser);
            setUser(mockUser);
            return mockUser;

            // Original code bypassed:
            // const data = await authService.login(email, password);
            // setUser(data);
            // return data;
        } catch (err) {
            setError(err.message || 'Login failed');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const signup = async (userData) => {
        setLoading(true);
        setError(null);
        try {
            const data = await authService.signup(userData);

            console.log('AuthContext: Signup success:', data);
            // Auto login after signup? or just return success
            return data;
        } catch (err) {
            setError(err.message || 'Signup failed');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        authService.logout();
        setUser(null);
    };

    const value = {
        user,
        loading,
        error,
        login,
        signup,
        logout,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export default AuthContext;
