import { Link } from 'react-router-dom';
import { Briefcase, ChevronDown, Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

export function PublicNavbar() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <nav className="bg-white dark:bg-[#0F172A] border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center">
          <Link to="/" className="flex items-center space-x-2">
            <Briefcase className="h-8 w-8 text-[#00B8D4]" />
            <span className="text-2xl font-bold text-gray-900 dark:text-white">JobPortal</span>
          </Link>
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/" className="text-gray-700 dark:text-gray-300 hover:text-[#00B8D4] font-medium transition-colors">
              Home
            </Link>
            <button className="flex items-center space-x-1 text-gray-700 dark:text-gray-300 hover:text-[#00B8D4] font-medium transition-colors">
              <span>Jobs</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            <button className="flex items-center space-x-1 text-gray-700 dark:text-gray-300 hover:text-[#00B8D4] font-medium transition-colors">
              <span>Explore</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            <Link to="/contact" className="text-gray-700 dark:text-gray-300 hover:text-[#00B8D4] font-medium transition-colors">
              Contact us
            </Link>
            <button className="flex items-center space-x-1 text-gray-700 dark:text-gray-300 hover:text-[#00B8D4] font-medium transition-colors">
              <span>Store</span>
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? (
                <Sun className="h-5 w-5 text-yellow-500" />
              ) : (
                <Moon className="h-5 w-5 text-gray-700" />
              )}
            </button>
            <Link
              to="/login?role=recruiter"
              className="px-6 py-2.5 bg-[#1E293B] hover:bg-[#0F172A] text-white font-semibold rounded-lg transition-all"
            >
              RECRUITERS LOGIN
            </Link>
            <Link
              to="/login?role=candidate"
              className="px-6 py-2.5 bg-[#84CC16] hover:bg-[#65A30D] text-white font-semibold rounded-lg transition-all"
            >
              JOB SEEKERS LOGIN
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
