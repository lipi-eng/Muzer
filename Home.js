import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import { Heart, MessageCircle, Send, Plus } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Home = () => {
  const [newPost, setNewPost] = useState('');
  const [showCreatePost, setShowCreatePost] = useState(false);
  const queryClient = useQueryClient();

  // Fetch posts
  const { data: postsData, isLoading } = useQuery(
    'posts',
    async () => {
      const response = await axios.get(`${API_URL}/api/posts`);
      return response.data;
    },
    {
      refetchInterval: 30000, // Refetch every 30 seconds
    }
  );

  // Create post mutation
  const createPostMutation = useMutation(
    async (content) => {
      const response = await axios.post(`${API_URL}/api/posts`, { content });
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('posts');
        setNewPost('');
        setShowCreatePost(false);
        toast.success('Post created successfully!');
      },
      onError: (error) => {
        toast.error(error.response?.data?.error || 'Failed to create post');
      },
    }
  );

  // Like post mutation
  const likePostMutation = useMutation(
    async (postId) => {
      const response = await axios.post(`${API_URL}/api/posts/${postId}/like`);
      return { postId, ...response.data };
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('posts');
      },
      onError: (error) => {
        toast.error(error.response?.data?.error || 'Failed to like post');
      },
    }
  );

  const handleCreatePost = (e) => {
    e.preventDefault();
    if (newPost.trim()) {
      createPostMutation.mutate(newPost.trim());
    }
  };

  const handleLikePost = (postId) => {
    likePostMutation.mutate(postId);
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto p-4">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-gray-300 rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-300 rounded w-1/4 mb-2"></div>
                  <div className="h-3 bg-gray-300 rounded w-1/6"></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-300 rounded"></div>
                <div className="h-4 bg-gray-300 rounded w-3/4"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-4">
      {/* Create Post */}
      <div className="card mb-6">
        {!showCreatePost ? (
          <button
            onClick={() => setShowCreatePost(true)}
            className="w-full flex items-center space-x-3 p-4 text-left text-gray-500 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <Plus size={20} />
            <span>What's on your mind?</span>
          </button>
        ) : (
          <form onSubmit={handleCreatePost} className="space-y-4">
            <textarea
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              placeholder="What's on your mind?"
              className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              rows={3}
              autoFocus
            />
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => {
                  setShowCreatePost(false);
                  setNewPost('');
                }}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newPost.trim() || createPostMutation.isLoading}
                className="btn btn-primary flex items-center space-x-2"
              >
                <Send size={16} />
                <span>
                  {createPostMutation.isLoading ? 'Posting...' : 'Post'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Posts Feed */}
      <div className="space-y-6">
        {postsData?.posts?.length === 0 ? (
          <div className="text-center py-12">
            <MessageCircle size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No posts yet</h3>
            <p className="text-gray-500">Be the first to share something!</p>
          </div>
        ) : (
          postsData?.posts?.map((post) => (
            <div key={post.id} className="card">
              {/* Post Header */}
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                  <span className="text-primary-600 font-medium">
                    {post.author.username.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-gray-900">{post.author.username}</h4>
                  <p className="text-sm text-gray-500">
                    {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </div>

              {/* Post Content */}
              <div className="mb-4">
                <p className="text-gray-900 whitespace-pre-wrap">{post.content}</p>
                {post.imageUrl && (
                  <img
                    src={post.imageUrl}
                    alt="Post"
                    className="mt-3 rounded-lg max-w-full h-auto"
                  />
                )}
              </div>

              {/* Post Actions */}
              <div className="flex items-center space-x-4 pt-3 border-t border-gray-200">
                <button
                  onClick={() => handleLikePost(post.id)}
                  disabled={likePostMutation.isLoading}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                    post.likes?.some(like => like.userId === post.author.id)
                      ? 'text-red-600 bg-red-50 hover:bg-red-100'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Heart
                    size={18}
                    className={
                      post.likes?.some(like => like.userId === post.author.id)
                        ? 'fill-current'
                        : ''
                    }
                  />
                  <span>{post._count?.likes || 0}</span>
                </button>

                <button className="flex items-center space-x-2 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors">
                  <MessageCircle size={18} />
                  <span>Comment</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Home;