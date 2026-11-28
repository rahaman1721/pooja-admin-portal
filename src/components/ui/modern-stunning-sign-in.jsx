"use client";

import React, { useState } from "react";
import { Mail, Lock, User, ArrowRight, ShieldCheck } from "lucide-react";

export const SignIn1 = ({
  onSignIn,
  onSignUp,
  loading = false,
  error: externalError = "",
  initialMode = "signin",
  title = "Pooja Scans AI Admin",
  subtitle = "Secure Admin & Operations Portal",
  onModeSwitch,
}) => {
  const [mode, setMode] = useState(initialMode); // 'signin' | 'signup'
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState("");

  const validateEmail = (emailStr) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr);
  };

  const handleModeToggle = (newMode) => {
    setMode(newMode);
    setLocalError("");
    if (onModeSwitch) onModeSwitch(newMode);
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    setLocalError("");

    if (!email || !password) {
      setLocalError("Please enter both email and password.");
      return;
    }
    if (!validateEmail(email)) {
      setLocalError("Please enter a valid email address.");
      return;
    }

    if (mode === "signup") {
      if (!name) {
        setLocalError("Please enter your full name.");
        return;
      }
      if (password.length < 6) {
        setLocalError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setLocalError("Passwords do not match.");
        return;
      }
      if (onSignUp) {
        onSignUp({ name, email, password });
      }
    } else {
      if (onSignIn) {
        onSignIn({ email, password });
      }
    }
  };

  const displayError = externalError || localError;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0d0f17] relative overflow-hidden w-full p-4">
      {/* Background Glow Elements */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

      {/* Centered glass card */}
      <div className="relative z-10 w-full max-w-md rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-2xl p-8 flex flex-col items-center transition-all duration-300">
        {/* Logo */}
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-500 mb-5 shadow-lg shadow-indigo-500/30">
          <ShieldCheck className="w-8 h-8 text-white" />
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-white mb-1 text-center tracking-tight">
          {title}
        </h2>
        <p className="text-xs text-slate-400 mb-6 text-center font-medium">
          {subtitle}
        </p>

        {/* Mode Selector Tabs */}
        <div className="flex w-full p-1 bg-white/5 rounded-full border border-white/10 mb-6">
          <button
            type="button"
            onClick={() => handleModeToggle("signin")}
            className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all duration-200 ${
              mode === "signin"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => handleModeToggle("signup")}
            className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all duration-200 ${
              mode === "signup"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col w-full gap-4">
          <div className="w-full flex flex-col gap-3">
            {mode === "signup" && (
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  placeholder="Full Name"
                  type="text"
                  value={name}
                  disabled={loading}
                  className="w-full pl-11 pr-5 py-3 rounded-xl bg-white/10 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 border border-white/5 transition"
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                placeholder="Email Address"
                type="email"
                value={email}
                disabled={loading}
                className="w-full pl-11 pr-5 py-3 rounded-xl bg-white/10 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 border border-white/5 transition"
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                placeholder="Password"
                type="password"
                value={password}
                disabled={loading}
                className="w-full pl-11 pr-5 py-3 rounded-xl bg-white/10 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 border border-white/5 transition"
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {mode === "signup" && (
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  placeholder="Confirm Password"
                  type="password"
                  value={confirmPassword}
                  disabled={loading}
                  className="w-full pl-11 pr-5 py-3 rounded-xl bg-white/10 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 border border-white/5 transition"
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            )}

            {displayError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 font-medium text-left flex items-center gap-2">
                <span>⚠️</span>
                <span>{displayError}</span>
              </div>
            )}
          </div>

          <hr className="opacity-10 border-white my-1" />

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold px-5 py-3 rounded-full shadow-lg shadow-indigo-600/25 transition-all mb-3 text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span className="inline-block animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4" />
              ) : (
                <>
                  <span>{mode === "signin" ? "Sign In to Dashboard" : "Register Admin Account"}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {/* Quick SSO / Google Option */}
            <button
              type="button"
              onClick={() => alert("SSO via AWS Cognito active.")}
              className="w-full flex items-center justify-center gap-2 bg-white/5 border border-white/10 rounded-full px-5 py-3 font-medium text-slate-200 shadow hover:bg-white/10 transition mb-3 text-sm cursor-pointer"
            >
              <img
                src="https://images.unsplash.com/photo-1573804633927-bf7713b2968a?w=40&auto=format&fit=crop&q=80"
                alt="Google SSO"
                className="w-4 h-4 rounded-full object-cover"
              />
              <span>Continue with Enterprise SSO</span>
            </button>

            <div className="w-full text-center mt-2">
              <span className="text-xs text-slate-400">
                {mode === "signin" ? (
                  <>
                    Need an admin account?{" "}
                    <button
                      type="button"
                      onClick={() => handleModeToggle("signup")}
                      className="underline text-indigo-400 hover:text-indigo-300 font-medium ml-1"
                    >
                      Sign up here
                    </button>
                  </>
                ) : (
                  <>
                    Already registered?{" "}
                    <button
                      type="button"
                      onClick={() => handleModeToggle("signin")}
                      className="underline text-indigo-400 hover:text-indigo-300 font-medium ml-1"
                    >
                      Sign in instead
                    </button>
                  </>
                )}
              </span>
            </div>
          </div>
        </form>
      </div>

      {/* User count and avatars */}
      <div className="relative z-10 mt-8 flex flex-col items-center text-center">
        <p className="text-slate-400 text-xs mb-2">
          Join <span className="font-semibold text-white">verified operators</span> already managing Pooja Scans AI.
        </p>
        <div className="flex -space-x-2">
          <img
            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
            alt="Admin User"
            className="w-8 h-8 rounded-full border-2 border-[#0d0f17] object-cover"
          />
          <img
            src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80"
            alt="Admin User"
            className="w-8 h-8 rounded-full border-2 border-[#0d0f17] object-cover"
          />
          <img
            src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80"
            alt="Admin User"
            className="w-8 h-8 rounded-full border-2 border-[#0d0f17] object-cover"
          />
          <img
            src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80"
            alt="Admin User"
            className="w-8 h-8 rounded-full border-2 border-[#0d0f17] object-cover"
          />
        </div>
      </div>
    </div>
  );
};

export default SignIn1;
