import React, { useState } from 'react';
import { Leaf, AlertCircle, Loader } from 'lucide-react';
import { Facebook } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import facebookAuthService from '../services/facebookAuth';

const Login: React.FC = () => {
  const { login, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isLoading = loading || authLoading;

  const handleFacebookLogin = async () => {
    setError(null);

    if (!facebookAuthService.isConfigured()) {
      setError('Facebook authentication requires app credentials. Please configure your Facebook app in .env.local file. See setup instructions.');
      return;
    }

    const clientId = import.meta.env.VITE_FACEBOOK_CLIENT_ID;
    if (!clientId || clientId === '123456789' || clientId === 'your_facebook_client_id_here') {
      setError('Facebook app credentials are not configured. Please add your real Facebook Client ID and Secret to .env.local file.');
      return;
    }

    try {
      facebookAuthService.login(true);
    } catch (error) {
      console.error('Failed to initiate Facebook login:', error);
      setError('Failed to start Facebook authentication');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-2xl shadow-xl text-center">
        <div>
          <div className="mx-auto h-12 w-auto bg-green-500 rounded-full flex items-center justify-center">
            <Leaf className="h-8 w-8 text-white" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
            Join GreenPath
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Log in to save your journeys, track your impact, and earn rewards!
          </p>
        </div>
        <div className="mt-8 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <AlertCircle className="h-5 w-5 text-red-400" />
                <div className="ml-3">
                  <p className="text-sm text-red-800">{error}</p>
                  {error.toLowerCase().includes('credentials') && (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded">
                      <p className="text-xs text-blue-800 font-medium mb-2">Quick Setup Guide:</p>
                      {error.toLowerCase().includes('facebook') && (
                        <ol className="text-xs text-blue-700 space-y-1 list-decimal list-inside">
                          <li>Go to <a href="https://developers.facebook.com/" target="_blank" rel="noopener noreferrer" className="underline">Facebook Developer Console</a></li>
                          <li>Create an app and add Facebook Login product</li>
                          <li>Get your Facebook App ID and Secret</li>
                          <li>Update .env.local with VITE_FACEBOOK_CLIENT_ID, SECRET, REDIRECT_URI</li>
                        </ol>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <button
            onClick={handleFacebookLogin}
            disabled={isLoading}
            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader className="w-5 h-5 mr-2 animate-spin" />
                Connecting to Facebook...
              </>
            ) : (
              <>
                <Facebook className="w-5 h-5 mr-2" />
                Login with Facebook
              </>
            )}
          </button>
          
          <div className="text-sm text-center">
            <Link to="/" className="font-medium text-green-600 hover:text-green-500">
              Or continue as a guest
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;