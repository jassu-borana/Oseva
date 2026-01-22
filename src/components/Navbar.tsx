import { Link, useLocation } from 'react-router-dom';
import { MapPin, Menu, User, LogOut, X, Shield } from 'lucide-react';
import { useState } from 'react';
import { GovtSector, SECTOR_INFO } from '@/types/complaint';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface NavbarProps {
  currentSector: GovtSector | null;
  onSectorChange: (sector: GovtSector | null) => void;
  address?: string | null;
}

const sectors = Object.keys(SECTOR_INFO) as GovtSector[];

export function Navbar({ currentSector, onSectorChange, address }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, signOut, isAuthenticated } = useAuth();
  const { isAdmin } = useUserRole();
  const location = useLocation();

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <nav className="nav-glass sticky top-0 z-50">
      <div className="container mx-auto px-4">
        {/* Top bar */}
        <div className="flex items-center justify-between h-14">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center">
              <span className="text-lg">🏛️</span>
            </div>
            <span className="font-display font-bold text-lg text-primary-foreground">
              NagarSeva
            </span>
          </Link>

          {/* Location display */}
          {address && (
            <div className="hidden md:flex items-center gap-2 text-primary-foreground/80 text-sm max-w-xs truncate">
              <MapPin className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{address}</span>
            </div>
          )}

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="bg-secondary text-secondary-foreground text-sm">
                        {user?.email?.charAt(0).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link to="/my-complaints" className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      My Complaints
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link to="/admin" className="flex items-center gap-2">
                          <Shield className="w-4 h-4" />
                          Admin Dashboard
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild variant="secondary" size="sm">
                <Link to="/auth">Login</Link>
              </Button>
            )}

            <Button 
              variant="ghost" 
              size="icon"
              className="md:hidden text-primary-foreground hover:bg-primary-foreground/10"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Sector tabs - Desktop */}
        <div className="hidden md:flex items-center gap-1 pb-2 overflow-x-auto scrollbar-hide">
          <button
            onClick={() => onSectorChange(null)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
              currentSector === null
                ? 'bg-secondary text-secondary-foreground'
                : 'text-primary-foreground/80 hover:bg-primary-foreground/10'
            }`}
          >
            All Issues
          </button>
          {sectors.map((sector) => (
            <button
              key={sector}
              onClick={() => onSectorChange(sector)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex items-center gap-1.5 ${
                currentSector === sector
                  ? 'bg-secondary text-secondary-foreground'
                  : 'text-primary-foreground/80 hover:bg-primary-foreground/10'
              }`}
            >
              <span>{SECTOR_INFO[sector].icon}</span>
              <span className="hidden lg:inline">{SECTOR_INFO[sector].label}</span>
            </button>
          ))}
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-primary-foreground/20">
            {address && (
              <div className="flex items-center gap-2 text-primary-foreground/80 text-sm mb-4 px-2">
                <MapPin className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{address}</span>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  onSectorChange(null);
                  setMobileMenuOpen(false);
                }}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  currentSector === null
                    ? 'bg-secondary text-secondary-foreground'
                    : 'text-primary-foreground/80 hover:bg-primary-foreground/10'
                }`}
              >
                All Issues
              </button>
              {sectors.map((sector) => (
                <button
                  key={sector}
                  onClick={() => {
                    onSectorChange(sector);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                    currentSector === sector
                      ? 'bg-secondary text-secondary-foreground'
                      : 'text-primary-foreground/80 hover:bg-primary-foreground/10'
                  }`}
                >
                  <span>{SECTOR_INFO[sector].icon}</span>
                  <span className="truncate">{SECTOR_INFO[sector].label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
