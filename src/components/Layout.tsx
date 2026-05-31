import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Briefcase, Moon, Sun, User, LogOut, LayoutDashboard, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, profile, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center space-x-2 text-[#00B8D4] dark:text-[#00B8D4]">
                <Briefcase className="h-8 w-8" />
                <span className="text-xl font-bold">JobPortal</span>
              </Link>

              {user && (
                <div className="ml-10 flex items-center space-x-4">
                  <Link
                    to="/jobs"
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive('/jobs')
                        ? 'text-[#00B8D4] dark:text-[#00B8D4] bg-[#00B8D4]/10'
                        : 'text-gray-700 dark:text-gray-300 hover:text-[#00B8D4] dark:hover:text-[#00B8D4]'
                    }`}
                  >
                    <Search className="h-4 w-4 inline mr-1" />
                    {profile?.role === 'candidate' ? 'Find Jobs' : 'Browse Jobs'}
                  </Link>
                  <Link
                    to="/dashboard"
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive('/dashboard')
                        ? 'text-[#00B8D4] dark:text-[#00B8D4] bg-[#00B8D4]/10'
                        : 'text-gray-700 dark:text-gray-300 hover:text-[#00B8D4] dark:hover:text-[#00B8D4]'
                    }`}
                  >
                    <LayoutDashboard className="h-4 w-4 inline mr-1" />
                    Dashboard
                  </Link>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                aria-label="Toggle theme"
              >
                {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>

              {user ? (
                <div className="flex items-center space-x-3">
                  <Link
                    to="/profile"
                    className="flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <User className="h-5 w-5" />
                    <span className="hidden md:inline">{profile?.full_name}</span>
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <LogOut className="h-5 w-5" />
                    <span className="hidden md:inline">Logout</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main>{children}</main>

      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-gray-600 dark:text-gray-400 text-sm">
            &copy; {new Date().getFullYear()} JobPortal. Built with modern tech for the future of hiring.
          </p>
        </div>
      </footer>
    </div>
  );
}
