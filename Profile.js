import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useQuery } from 'react-query';
import axios from 'axios';
import { formatDistanceToNow } from 'date-fns';
import { User, Calendar, MessageCircle, Heart } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Profile = () => {
  const { user } = useAuth();

  // Fetch user's posts
  const { data: postsData, isLoading } = useQuery(
    ['userPosts', user?.id],
    async () => {
      const response = await axios.get(`${API_URL}/api/posts?author=${user.id}`);
      return response.data;
    },
    {
      enabled: !!user?.id,
    }
  );

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <div className="animate-pulse">
          <div className="card mb-6">
            <div className="flex items-center space-x-4">
              <div className="w-20 h-20 bg-gray-300 rounded-full"></div>
              <div className="flex-1">
                <div className="h-6 bg-gray-300 rounded w-1/4 mb-2"></div>
                <div className="h-4 bg-gray-300 rounded w-1/6 mb-2"></div>
                <div className="h-4 bg-gray-300 rounded w-1/3"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4">
      {/* Profile Header */}
      <div className="card mb-6">
        <div className="flex items-center space-x-6">
          <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.username}
                className="w-20 h-20 rounded-full object-cover"
              />
            ) : (
              <User size={40} className="text-primary-600" />
            )}
          </div>
          
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 mb-1">
              {user?.username}
            </h1>
            <p className="text-gray-600 mb-2">{user?.email}</p>
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <Calendar size={16} />
                <span>
                  Joined {formatDistanceToNow(new Date(user?.createdAt), { addSuffix: true })}
                </span>
              </div>
              <div className="flex items-center space-x-1">
                <MessageCircle size={16} />
                <span>{postsData?.posts?.length || 0} posts</span>
              </div>
            </div>
          </div>
        </div>

        {user?.bio && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <p className="text-gray-700">{user.bio}</p>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card text-center">
          <div className="text-2xl font-bold text-primary-600 mb-1">
            {postsData?.posts?.length || 0}
          </div>
          <div className="text-sm text-gray-600">Posts</div>
        </div>
        
        <div className="card text-center">
          <div className="text-2xl font-bold text-red-600 mb-1">
            {postsData?.posts?.reduce((total, post) => total + (post._count?.likes || 0), 0) || 0}
          </div>
          <div className="text-sm text-gray-600">Total Likes</div>
        </div>
        
        <div className="card text-center">
          <div className="text-2xl font-bold text-green-600 mb-1">
            {postsData?.posts?.filter(post => 
              new Date(post.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
            ).length || 0}
          </div>
          <div className="text-sm text-gray-600">Posts This Week</div>
        </div>
      </div>

      {/* Recent Posts */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Posts</h2>
        
        {postsData?.posts?.length === 0 ? (
          <div className="text-center py-12">
            <MessageCircle size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No posts yet</h3>
            <p className="text-gray-500">Start sharing your thoughts with the community!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {postsData?.posts?.slice(0, 5).map((post) => (
              <div key={post.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-500">
                    {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                  </span>
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <div className="flex items-center space-x-1">
                      <Heart size={14} />
                      <span>{post._count?.likes || 0}</span>
                    </div>
                  </div>
                </div>
                
                <p className="text-gray-900 whitespace-pre-wrap">{post.content}</p>
                
                {post.imageUrl && (
                  <img
                    src={post.imageUrl}
                    alt="Post"
                    className="mt-3 rounded-lg max-w-full h-auto"
                  />
                )}
              </div>
            ))}
            
            {postsData?.posts?.length > 5 && (
              <div className="text-center pt-4">
                <p className="text-sm text-gray-500">
                  Showing 5 of {postsData.posts.length} posts
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;