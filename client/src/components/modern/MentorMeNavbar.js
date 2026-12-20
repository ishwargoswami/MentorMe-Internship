import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Navbar, 
  NavBody, 
  NavItems, 
  MobileNav, 
  MobileNavHeader, 
  MobileNavMenu, 
  MobileNavToggle, 
  NavbarButton 
} from '../ui/Navbar';

const MentorMeNavbar = () => {
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    { name: "Features", link: "#features" },
    { name: "Categories", link: "#categories" },
    { name: "Reviews", link: "#testimonials" },
    { name: "About", link: "#about" }
  ];

  const handleNavigation = (path) => {
    navigate(path);
    setIsMobileMenuOpen(false);
  };

  return (
    <Navbar>
        {/* Desktop Navigation */}
        <NavBody>
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">M</span>
            </div>
            <span className="font-bold text-xl text-gray-900 dark:text-white">MentorMe</span>
          </div>

          {/* Navigation Items */}
          <NavItems items={navItems} />

          {/* Action Buttons */}
          <div className="flex items-center space-x-3">
            <NavbarButton 
              variant="secondary" 
              onClick={() => handleNavigation('/login')}
              as="button"
            >
              Login
            </NavbarButton>
            <NavbarButton 
              variant="primary" 
              onClick={() => handleNavigation('/signup')}
              as="button"
            >
              Get Started
            </NavbarButton>
          </div>
        </NavBody>

        {/* Mobile Navigation */}
        <MobileNav>
          <MobileNavHeader>
            {/* Mobile Logo */}
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">M</span>
              </div>
              <span className="font-bold text-xl text-gray-900 dark:text-white">MentorMe</span>
            </div>

            {/* Mobile Menu Toggle */}
            <MobileNavToggle 
              isOpen={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            />
          </MobileNavHeader>

          {/* Mobile Menu */}
          <MobileNavMenu 
            isOpen={isMobileMenuOpen}
            onClose={() => setIsMobileMenuOpen(false)}
          >
            {navItems.map((item, idx) => (
              <a
                key={idx}
                href={item.link}
                className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {item.name}
              </a>
            ))}
            <div className="flex flex-col space-y-2 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button 
                onClick={() => handleNavigation('/login')}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md text-left"
              >
                Login
              </button>
              <button 
                onClick={() => handleNavigation('/signup')}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Get Started
              </button>
            </div>
          </MobileNavMenu>
        </MobileNav>
      </Navbar>
  );
};

export default MentorMeNavbar;
