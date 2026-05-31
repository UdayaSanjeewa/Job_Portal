import { Briefcase } from 'lucide-react';

export function PublicFooter() {
  return (
    <footer className="bg-white dark:bg-[#0F172A] border-t border-gray-200 dark:border-gray-800 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center space-x-2 mb-4 md:mb-0">
            <Briefcase className="h-6 w-6 text-[#00B8D4]" />
            <span className="text-lg font-bold text-gray-900 dark:text-white">XpressJobs</span>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            &copy; 2025 XpressJobs. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
