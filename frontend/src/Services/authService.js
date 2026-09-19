const API_URL = `${import.meta.env.VITE_API_URL}/auth/`;

const authService = {
    login: async (email, password) => {
        try {
            console.log("Simulating 10s delay...");
            await new Promise(resolve => setTimeout(resolve, 10000)); // 10 second delay
            console.log('Sending login request to:', `${API_URL}login`);
            console.log('Payload:', { email, password });
            const response = await fetch(`${API_URL}login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();
            console.log('Login Response:', data);

            if (!response.ok) {
                throw new Error(data.error || 'Login failed');
            }

            if (data.token) {
                authService.setSession(data.user, data.token);
            }
            return data.user;
        } catch (error) {
            console.error("Login Service Error:", error);
            throw error;
        }
    },

    signup: async (userData) => {
        try {
            console.log('Sending signup request to:', `${API_URL}signup`);
            console.log('Payload:', userData);
            const response = await fetch(`${API_URL}signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData),
            });

            const data = await response.json();
            console.log('Signup Response:', data);

            if (!response.ok) {
                throw new Error(data.error || 'Signup failed');
            }

            return data;
        } catch (error) {
            console.error("Signup Service Error:", error);
            throw error;
        }
    },

    setSession: (user, token = null) => {
        // Set expiry for 30 minutes from now (professional standard)
        const expiryTime = new Date().getTime() + (30 * 60 * 1000); 
        localStorage.setItem('user', JSON.stringify(user));
        if (token) localStorage.setItem('token', token);
        localStorage.setItem('sessionExpiry', expiryTime.toString());
    },

    extendSession: () => {
        if (localStorage.getItem('user')) {
            const expiryTime = new Date().getTime() + (30 * 60 * 1000);
            localStorage.setItem('sessionExpiry', expiryTime.toString());
        }
    },

    logout: () => {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        localStorage.removeItem('sessionExpiry');
    },

    getCurrentUser: () => {
        const expiry = localStorage.getItem('sessionExpiry');
        if (expiry) {
            if (new Date().getTime() > parseInt(expiry)) {
                // Session expired!
                authService.logout();
                return null;
            }
        }
        return JSON.parse(localStorage.getItem('user'));
    },
};

export default authService;
