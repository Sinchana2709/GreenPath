import React, { useEffect, useState } from 'react';
import { Leaf, User, MapPin, Zap } from 'lucide-react';
import { useAuth } from './AuthContext';
import { listJourneys } from '../services/journeys';
import { loadJourneys as loadLocalJourneys } from '../utils/storage';
import { awardPointsForDistance } from '../services/gamification';
import radhikaImage from "./radhika.jpeg";
import vanithaImage from "./vanitha.png";
import keerthanaImage from "./keerthana.jpeg";
import sinchanaImage from "./sinchana.png";

interface LeaderboardUser {
  id: string;
  username: string;
  fullName?: string;
  profilePicture?: string;
  points: number;
  co2Saved: number;
  totalJourneys: number;
  totalDistance: number;
  rank: number;
  journeySummary: {
    walking: number;
    cycling: number;
    transit: number;
    driving: number;
  };
}

const Achievements: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [currentUserStats, setCurrentUserStats] = useState<LeaderboardUser | null>(null);

  // NOTE: In a production app, this data would be fetched from a backend service.
  const getSampleLeaderboard = (): LeaderboardUser[] => [
    {
      id: '1',
      username: 'ecowarrior_sarah',
      fullName: 'Keerthana N',
      profilePicture: keerthanaImage,  
      points: 2847,
      co2Saved: 127.3,
      totalJourneys: 89,
      totalDistance: 456.7,
      rank: 1,
      journeySummary: { walking: 23, cycling: 34, transit: 28, driving: 4 }
    },
  {
    id: '2',
    username: 'greenbike_mike',
    fullName: 'Radhika A M',
    profilePicture: radhikaImage, // This is where you update the value
    points: 2156,
    co2Saved: 98.7,
    totalJourneys: 67,
    totalDistance: 389.2,
    rank: 2,
    journeySummary: { walking: 15, cycling: 42, transit: 8, driving: 2 }
  },
    {
      id: '3',
      username: 'sustainable_anna',
      fullName: 'Sinchana K',
      profilePicture: sinchanaImage,
      points: 1923,
      co2Saved: 87.4,
      totalJourneys: 54,
      totalDistance: 312.8,
      rank: 3,
      journeySummary: { walking: 18, cycling: 21, transit: 12, driving: 3 }
    },
    {
      id: '4',
      username: 'planetfriend_david',
      fullName: 'Vanitha Lakshmi N',
      profilePicture: vanithaImage,
      points: 1654,
      co2Saved: 76.9,
      totalJourneys: 43,
      totalDistance: 267.5,
      rank: 4,
      journeySummary: { walking: 12, cycling: 18, transit: 11, driving: 2 }
    },
    {
      id: '5',
      username: 'ecotravel_lisa',
      fullName: 'Lisa Thompson',
      profilePicture: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face',
      points: 1432,
      co2Saved: 65.2,
      totalJourneys: 38,
      totalDistance: 234.1,
      rank: 5,
      journeySummary: { walking: 14, cycling: 16, transit: 6, driving: 2 }
    },
    {
      id: '6',
      username: 'greencommute_james',
      fullName: 'James Wilson',
      profilePicture: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face',
      points: 1287,
      co2Saved: 58.7,
      totalJourneys: 35,
      totalDistance: 198.3,
      rank: 6,
      journeySummary: { walking: 10, cycling: 19, transit: 4, driving: 2 }
    },
    {
      id: '7',
      username: 'sustainable_maria',
      fullName: 'Maria Garcia',
      profilePicture: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=150&h=150&fit=crop&crop=face',
      points: 1156,
      co2Saved: 52.4,
      totalJourneys: 31,
      totalDistance: 176.8,
      rank: 7,
      journeySummary: { walking: 11, cycling: 12, transit: 6, driving: 2 }
    },
    {
      id: '8',
      username: 'ecofriendly_alex',
      fullName: 'Alex Brown',
      profilePicture: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
      points: 987,
      co2Saved: 44.9,
      totalJourneys: 28,
      totalDistance: 156.2,
      rank: 8,
      journeySummary: { walking: 8, cycling: 14, transit: 4, driving: 2 }
    }
  ];

  // Load current user's data
  useEffect(() => {
    const loadUserData = async () => {
      setLoading(true);
      try {
        let userJourneys: any[] = [];
        if (user) {
          try {
            const userId = user.facebookId || user.instagramId || user.id || user.username;
            const firebaseJourneys = await listJourneys(userId);
            userJourneys = [...userJourneys, ...firebaseJourneys];
          } catch (firebaseError) {
            console.warn('Failed to load from Firebase:', firebaseError);
          }
        }
        try {
          const localJourneys = loadLocalJourneys();
          userJourneys = [...userJourneys, ...localJourneys];
        } catch (localError) {
          console.warn('Failed to load from localStorage:', localError);
        }

        let currentUser: LeaderboardUser | null = null;
        if (
          user &&
          userJourneys.length > 0 &&
          (user.id || user.username) &&
          user.username
        ) {
          const totalCo2 = userJourneys.reduce((sum, j) => sum + (j.co2SavedKg || 0), 0);
          const totalDistance = userJourneys.reduce((sum, j) => sum + (j.metrics?.distanceKm || j.distanceKm || 0), 0);
          const points = awardPointsForDistance(totalDistance);
          const journeySummary = {
            walking: userJourneys.filter(j => (j.mode || '').toLowerCase().includes('walking')).length,
            cycling: userJourneys.filter(j => (j.mode || '').toLowerCase().includes('bicycling') || (j.mode || '').toLowerCase().includes('cycling')).length,
            transit: userJourneys.filter(j => (j.mode || '').toLowerCase().includes('transit')).length,
            driving: userJourneys.filter(j => (j.mode || '').toLowerCase().includes('driving')).length
          };
          currentUser = {
            id: user.id || user.username,
            username: user.username,
            fullName: user.fullName,
            profilePicture: user.profilePicture,
            points,
            co2Saved: totalCo2,
            totalJourneys: userJourneys.length,
            totalDistance,
            rank: 0,
            journeySummary
          };
        }

        // Insert current user into leaderboard only if valid, deduplicate by id/username
        let leaderboardData = getSampleLeaderboard();
        if (currentUser && currentUser.id && currentUser.username) {
          leaderboardData = leaderboardData.filter(
            u => u.id !== currentUser.id && u.username !== currentUser.username
          );
          leaderboardData.push(currentUser);
        }
        // Remove any accidental duplicates by id or username
        const seen = new Set();
        leaderboardData = leaderboardData.filter(u => {
          const key = u.id + '|' + u.username;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        leaderboardData.sort((a, b) => b.points - a.points);
        leaderboardData = leaderboardData.map((u, idx) => ({ ...u, rank: idx + 1 }));

        setLeaderboard(leaderboardData);
        if (currentUser && currentUser.id && currentUser.username) {
          const updatedUser = leaderboardData.find(
            u => u.id === currentUser!.id || u.username === currentUser!.username
          ) || null;
          setCurrentUserStats(updatedUser);
        } else {
          setCurrentUserStats(null);
        }
      } catch (error) {
        console.error('Failed to load user data:', error);
        setLeaderboard(getSampleLeaderboard());
        setCurrentUserStats(null);
      } finally {
        setLoading(false);
      }
    };
    loadUserData();
  }, [user]);

  // Rank badge function
  const getRankBadge = (rank: number) => {
    const size = 48;
    const label = String(rank); // No '#' symbol
    const palettes: Record<number, { base: string; dark: string; light: string; text: string; ring: string }> = {
      1: { base: '#1B5E20', dark: '#123f15', light: '#2a7a2a', text: '#FFFFFF', ring: '#0e2f10' },
      2: { base: '#256D26', dark: '#184a19', light: '#2f812f', text: '#FFFFFF', ring: '#133a14' },
      3: { base: '#2E7D32', dark: '#205823', light: '#3b8f3e', text: '#FFFFFF', ring: '#1a471d' },
      4: { base: '#388E3C', dark: '#27672b', light: '#45a04a', text: '#FFFFFF', ring: '#215725' },
      5: { base: '#439B46', dark: '#2f6f33', light: '#51ad55', text: '#FFFFFF', ring: '#285d2b' },
      6: { base: '#4CAF50', dark: '#357c38', light: '#5dc561', text: '#FFFFFF', ring: '#2d6a30' },
      7: { base: '#66BB6A', dark: '#47964c', light: '#77c77b', text: '#FFFFFF', ring: '#3b7e40' },
      8: { base: '#81C784', dark: '#5ea965', light: '#90ce92', text: '#FFFFFF', ring: '#4f8e53' },
      9: { base: '#A5D6A7', dark: '#7fb482', light: '#b6deb7', text: '#1B5E20', ring: '#6aa46d' },
      10:{ base: '#C8E6C9', dark: '#9fcca2', light: '#d6edd7', text: '#1B5E20', ring: '#8bbf8f' },
    };
    const p = palettes[rank] || palettes[10];

    return (
      <div
        className="rounded-full shadow-md flex items-center justify-center font-bold"
        style={{
          width: size,
          height: size,
          background: `linear-gradient(145deg, ${p.light} 0%, ${p.base} 60%, ${p.dark} 100%)`,
          color: p.text,
          border: `2px solid ${p.ring}`,
          fontSize: '18px',
        }}
      >
        {label}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">🏆 GreenPath Leaderboard</h1>
          <p className="text-xl text-gray-600">Top eco-friendly travelers making a difference</p>
        </div>

        {/* Current User Stats */}
        {currentUserStats ? (
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-8 border-2 border-green-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900">Your Performance</h2>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500">Rank</span>
                <span className="text-2xl font-bold text-green-600">
                  {currentUserStats.rank}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-6 mb-6">
              {currentUserStats.profilePicture ? (
                <img
                  src={currentUserStats.profilePicture}
                  alt={currentUserStats.username}
                  className="w-16 h-16 rounded-full object-cover border-2 border-green-200"
                />
              ) : (
                <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center text-2xl">
                  <User className="w-8 h-8 text-white" />
                </div>
              )}
              <div>
                <h3 className="text-xl font-bold text-gray-900">{currentUserStats.fullName || currentUserStats.username}</h3>
                <p className="text-green-600 font-semibold">@{currentUserStats.username}</p>
                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <span className="flex items-center space-x-1">
                    <Zap className="w-4 h-4" />
                    <span>{currentUserStats.points} pts</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Leaf className="w-4 h-4" />
                    <span>{currentUserStats.co2Saved.toFixed(1)} kg CO₂</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-8 border-2 border-green-200 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Your Performance</h2>
            <p className="text-gray-500">Log in and complete journeys to see your stats here!</p>
          </div>
        )}

        {/* Leaderboard */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-green-500 to-emerald-700 p-6">
            <h2 className="text-2xl font-bold text-white text-center">Top Green Travelers</h2>
          </div>
          <div className="divide-y divide-gray-200">
            {leaderboard.map((user, index) => (
              <div key={user.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-center space-x-4">
                  {/* Rank Badge */}
                  {getRankBadge(user.rank || index + 1)}

                  {/* Profile */}
                  {user.profilePicture ? (
                    <img
                      src={user.profilePicture}
                      alt={user.username}
                      className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center text-2xl">
                      <User className="w-8 h-8 text-white" />
                    </div>
                  )}

                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{user.fullName || user.username}</h3>
                    <p className="text-gray-600">@{user.username}</p>
                    <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                      <span className="flex items-center space-x-1">
                        <Zap className="w-4 h-4" />
                        <span>{user.points} pts</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Leaf className="w-4 h-4" />
                        <span>{user.co2Saved.toFixed(1)} kg CO₂</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <MapPin className="w-4 h-4" />
                        <span>{user.totalJourneys} trips</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Achievements;