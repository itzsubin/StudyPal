import StaggeredMenu from '../Sidebar/StaggeredMenu';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../../Context/AuthContext';

const Menu = () => {
    const navigate = useNavigate();
    const { logout } = useAuth();

    return (
        <StaggeredMenu
            items={[
                { id: 'dashboard', label: 'Dashboard', link: '/dashboard' },
                { id: 'timed-session', label: 'Time-based Session', link: '#' },
                { id: 'your-notes', label: 'Your Notes', link: '#' },
            ]}
            onNavigate={(id) => {
                console.log('Navigate to:', id);
                if (id === 'dashboard') {
                    navigate('/dashboard');
                } else {
                    navigate('/' + id);
                }

            }}
            onSignOut={() => {
                logout();
                navigate('/');
            }}
            logoUrl={null}
            isFixed={false}
            menuButtonColor="#000"
            openMenuButtonColor="#000"
            className="navbar-staggered-menu"
        />
    );
};

export default Menu;