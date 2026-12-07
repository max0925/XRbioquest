"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useId, useRef } from "react";
import { Menu, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { User } from "@supabase/supabase-js";
import { getClassroomRole, type ClassroomRole } from "@/lib/classroom/roles";

export default function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<ClassroomRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobilePanelId = useId();
  const navRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const accountToggleRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const navItems = [
    { name: "Create", href: "/create" },
    { name: "Use Cases", href: "/use-cases" },
    { name: "Pricing", href: "/pricing" },
    { name: "About Us", href: "/about" },
  ];

  // Check auth state on mount and listen for changes
  useEffect(() => {
    const supabase = createClient();

    // Get initial session with error handling
    supabase.auth.getUser()
      .then(({ data: { user }, error }) => {
        if (error) {
          console.warn('[Navigation] Auth check failed (possibly invalid credentials):', error.message);
          setUser(null);
          setRole(null);
        } else {
          setUser(user);
          setRole(user ? getClassroomRole(user) : null);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.warn('[Navigation] Auth check error:', err.message);
        setUser(null);
        setRole(null);
        setLoading(false);
      });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setRole(session?.user ? getClassroomRole(session.user) : null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Close disclosures when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!navRef.current?.contains(event.target as Node)) {
        setMobileOpen(false);
      }
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function closeMenus() {
    setDropdownOpen(false);
    setMobileOpen(false);
  }

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      closeMenus();
      router.push("/");
      router.refresh();
    } catch (err) {
      console.error('[Navigation] Logout error:', err instanceof Error ? err.message : err);
      // Still close dropdown and redirect even if signOut fails
      closeMenus();
      router.push("/");
    }
  };

  // Get user initials for avatar
  const getInitials = (email: string) => {
    return email.charAt(0).toUpperCase();
  };

  return (
    <nav
      ref={navRef}
      className="fixed top-0 left-0 w-full bg-white border-b border-gray-100 z-50 shadow-sm"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;

        if (dropdownOpen) {
          setDropdownOpen(false);
          accountToggleRef.current?.focus();
        } else if (mobileOpen && mobileToggleRef.current?.getClientRects().length) {
          setMobileOpen(false);
          mobileToggleRef.current.focus();
        }
      }}
    >
      <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center">
        {/* Logo - links to home */}
        <Link href="/" onClick={closeMenus} className="flex shrink-0 items-center gap-3 hover:opacity-80 transition">
          <img
            src="/bio.png"
            alt="BioQuest Logo"
            className="w-10 h-10 rounded-full object-contain"
          />
          <span className="text-lg font-extrabold text-gray-900 tracking-tight">
            BIOQUEST
          </span>
        </Link>

        <button
          ref={mobileToggleRef}
          type="button"
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileOpen}
          aria-controls={mobilePanelId}
          onClick={() => {
            setDropdownOpen(false);
            setMobileOpen(!mobileOpen);
          }}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-gray-900 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 md:hidden"
        >
          {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>

        {/* Shared navigation and auth links */}
        <div
          id={mobilePanelId}
          className={`${mobileOpen ? "flex" : "hidden"} absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] flex-col gap-4 overflow-y-auto border-b border-gray-100 bg-white px-6 py-4 shadow-sm md:static md:flex md:max-h-none md:flex-row md:items-center md:gap-8 md:overflow-visible md:border-0 md:bg-transparent md:p-0 md:shadow-none`}
        >
          <div className="flex flex-col gap-1 text-[15px] font-medium text-gray-700 md:flex-row md:items-center md:gap-6">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={closeMenus}
                  aria-current={active ? "page" : undefined}
                  className={`relative py-2 transition-colors md:py-0 ${
                    active
                      ? "text-green-600 font-semibold"
                      : "hover:text-green-500"
                  }`}
                >
                  {item.name}
                  {active && (
                    <motion.div
                      layoutId="underline"
                      className="absolute left-0 right-0 -bottom-1 hidden h-[2px] rounded-full bg-green-600 md:block"
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Auth Buttons */}
          <div className="flex items-center gap-3">
          {loading ? (
            <div className="w-8 h-8 rounded-full bg-gray-100 animate-pulse" />
          ) : user ? (
            /* Logged in - show avatar dropdown */
            <div className="relative" ref={dropdownRef}>
              <button
                ref={accountToggleRef}
                type="button"
                aria-label="Account options"
                aria-expanded={dropdownOpen}
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 px-2 py-1 rounded-full hover:bg-gray-100 transition"
              >
                <div className="w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center text-sm font-semibold">
                  {getInitials(user.email || "U")}
                </div>
                <svg
                  className={`w-4 h-4 text-gray-500 transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                    className="right-0 z-50 mt-2 w-56 rounded-lg border border-gray-100 bg-white py-1 shadow-lg md:absolute"
                  >
                    {/* User email */}
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {user.email}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Signed in
                      </p>
                    </div>

                    {/* Menu items */}
                    <Link
                      href={role === 'student' ? '/student' : '/dashboard'}
                      onClick={closeMenus}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                    >
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                      </svg>
                      {role === 'student' ? 'My Learning' : 'Teacher Dashboard'}
                    </Link>

                    <Link
                      href={role === 'student' ? '/join' : '/classes'}
                      onClick={closeMenus}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                    >
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0v6m-6-3v2a6 6 0 0012 0v-2" />
                      </svg>
                      My Classes
                    </Link>

                    {role === 'teacher' && (
                      <>
                        <Link
                          href="/assignments"
                          onClick={closeMenus}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                        >
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5h6m-6 4h6m-6 4h4M7 3h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z" />
                          </svg>
                          Assignments
                        </Link>
                        <Link
                          href="/dashboard/gradebook"
                          onClick={closeMenus}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                        >
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 11l2 2 4-4m4-4v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2h10a2 2 0 012 2z" />
                          </svg>
                          Gradebook
                        </Link>
                      </>
                    )}

                    <Link
                      href="/settings"
                      onClick={closeMenus}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                    >
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      Settings
                    </Link>

                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      Log out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            /* Not logged in - show login/signup buttons */
            <>
              <Link
                href="/login"
                onClick={closeMenus}
                className="px-4 py-1.5 text-gray-700 text-sm font-medium hover:text-gray-900 transition"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                onClick={closeMenus}
                className="px-4 py-1.5 bg-green-600 text-white text-sm rounded-full font-medium hover:bg-green-700 transition"
              >
                Sign Up
              </Link>
            </>
          )}
          </div>
        </div>
      </div>
    </nav>
  );
}
