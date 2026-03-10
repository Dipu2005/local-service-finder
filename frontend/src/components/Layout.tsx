import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  HomeIcon, 
  WrenchScrewdriverIcon, 
  CalendarIcon, 
  UserIcon,
  ArrowLeftEndOnRectangleIcon,
  ExclamationTriangleIcon,
  UsersIcon,
  ChartBarIcon,
  ClockIcon,
  IdentificationIcon  // ← Added this missing import
} from '@heroicons/react/24/outline';

const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Get navigation items based on user role
  const getNavigation = () => {
    const baseNav = [
      { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    ];

    const customerNav = [
      { name: 'Services', href: '/services', icon: WrenchScrewdriverIcon },
      { name: 'Bookings', href: '/bookings', icon: CalendarIcon },
    ];

    const providerNav = [
      { name: 'My Services', href: '/provider/services', icon: WrenchScrewdriverIcon },
      { name: 'Job Requests', href: '/provider/requests', icon: CalendarIcon },
      { name: 'Earnings', href: '/provider/earnings', icon: ChartBarIcon },
      { name: 'Verification', href: '/provider/verification', icon: IdentificationIcon } // Now works
    ];

    const adminNav = [
      { name: 'Approvals', href: '/admin/approvals', icon: ClockIcon },
      { name: 'Verifications', href: '/admin/verifications', icon: IdentificationIcon }, // Added for admin
      { name: 'Users', href: '/admin/users', icon: UsersIcon },
      { name: 'Providers', href: '/admin/providers', icon: WrenchScrewdriverIcon },
      { name: 'Analytics', href: '/admin/analytics', icon: ChartBarIcon },
    ];

    switch(user?.role) {
      case 'admin':
        return [...baseNav, ...adminNav];
      case 'provider':
        return [...baseNav, ...providerNav];
      default:
        return [...baseNav, ...customerNav];
    }
  };

  const navigation = getNavigation();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Emergency Button - Only show for customers */}
      {user?.role === 'customer' && (
        <button
          onClick={() => navigate('/emergency')}
          className="fixed bottom-6 right-6 bg-red-600 text-white p-4 rounded-full shadow-lg hover:bg-red-700 transition z-50"
        >
          <ExclamationTriangleIcon className="h-6 w-6" />
        </button>
      )}

      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-lg">
        <div className="flex flex-col h-full">
          <div className="p-6">
            <h1 className="text-2xl font-bold text-blue-600">ServiceFinder</h1>
            <p className="text-xs text-gray-500 mt-1 capitalize">Logged in as {user?.role}</p>
          </div>
          
          <nav className="flex-1 px-4 space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className="flex items-center px-4 py-3 text-gray-700 rounded-lg hover:bg-blue-50 hover:text-blue-600 transition"
                >
                  <Icon className="h-5 w-5 mr-3" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t">
            <div className="mb-4 px-4 py-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600">Trust Score</p>
              <p className="text-lg font-semibold text-blue-600">{user?.trustScore || 70}%</p>
            </div>
            
            <button
              onClick={logout}
              className="flex items-center w-full px-4 py-3 text-gray-700 rounded-lg hover:bg-red-50 hover:text-red-600 transition"
            >
              <ArrowLeftEndOnRectangleIcon className="h-5 w-5 mr-3" />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="ml-64">
        <main className="p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;